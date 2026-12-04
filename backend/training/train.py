"""
Responsabilidad: Orquestador CLI del entrenamiento local; coordina carga, división,
preprocesamiento, búsqueda en rejilla, evaluación, robustez, gráficas y exportación.
"""
import argparse
import sys
import time
from pathlib import Path
from typing import Any, Dict, Optional

CURRENT_DIR = Path(__file__).resolve().parent
if str(CURRENT_DIR) not in sys.path:
    sys.path.insert(0, str(CURRENT_DIR))

import pandas as pd

from chart_data import build_charts_data
from config import (
    ARTIFACTS_DIR,
    DEFAULT_CSV_PATH,
    DEFAULT_EPS_GRID,
    DEFAULT_MIN_SAMPLES_GRID,
    DEFAULT_RANDOM_STATE,
    MAX_CORE_SAMPLES_EXPORT,
    N_PCA_COMPONENTS,
    ROBUSTNESS_SEEDS,
)
from core_samples import subsample_core_samples
from data_loading import load_and_clean_data
from dbscan_safe import fit_dbscan_memory_safe
from evaluation import evaluate_against_core_samples
from export_artifacts import build_dataset_summary, save_all_artifacts
from grid_search import run_grid_search
from preprocessing import fit_scaler_and_pca, transform_with_scaler_pca
from robustness import load_existing_robustness, run_multi_seed_robustness
from splitting import split_dataset_without_leakage


def run_single_seed_pipeline(
    df_clean: pd.DataFrame,
    seed: int,
    eps: Optional[float] = None,
    min_samples: Optional[int] = None,
    n_components: int = N_PCA_COMPONENTS,
    max_core_samples_export: int = MAX_CORE_SAMPLES_EXPORT,
    verbose: bool = True,
) -> Dict[str, Any]:
    """Ejecuta split -> scaler+PCA -> rejilla en validación -> evaluación en test para una semilla."""
    splits = split_dataset_without_leakage(df_clean, random_state=seed)
    X_train_pca, scaler, pca, explained_var = fit_scaler_and_pca(
        splits["X_train"], n_components=n_components, random_state=seed
    )
    X_val_pca = transform_with_scaler_pca(splits["X_val"], scaler, pca)
    X_test_pca = transform_with_scaler_pca(splits["X_test"], scaler, pca)
    real_prev = splits["real_fraud_prevalence"]

    grid_df = None
    if eps is not None and min_samples is not None:
        selection_mode = "cli_args"
        chosen_eps, chosen_ms = float(eps), int(min_samples)
    else:
        selection_mode = "grid_search"
        eps_grid = [float(eps)] if eps is not None else DEFAULT_EPS_GRID
        ms_grid = [int(min_samples)] if min_samples is not None else DEFAULT_MIN_SAMPLES_GRID
        chosen_eps, chosen_ms, grid_df = run_grid_search(
            X_train_pca, X_val_pca, splits["y_val"], eps_grid, ms_grid,
            real_prev, max_core_samples_export, seed, verbose=verbose,
        )

    core_samples, _, _, n_clusters, n_noise = fit_dbscan_memory_safe(
        X_train_pca, eps=chosen_eps, min_samples=chosen_ms
    )
    core_export = subsample_core_samples(core_samples, max_core_samples_export, seed)

    return {
        "seed": seed,
        "selection_mode": selection_mode,
        "chosen_eps": chosen_eps,
        "chosen_min_samples": chosen_ms,
        "n_clusters": int(n_clusters),
        "n_noise_train": int(n_noise),
        "n_cores_total": int(core_samples.shape[0]),
        "n_cores_exported": int(core_export.shape[0]),
        "explained_var_pct": explained_var,
        "real_prevalence": real_prev,
        "unused_legit_count": splits["unused_legit_count"],
        "feature_names": list(splits["X_train"].columns),
        "X_train_pca": X_train_pca,
        "X_test_pca": X_test_pca,
        "X_test": splits["X_test"],
        "y_test": splits["y_test"],
        "scaler": scaler,
        "pca": pca,
        "core_samples_export": core_export,
        "grid_df": grid_df,
        "train_metrics": evaluate_against_core_samples(X_train_pca, splits["y_train"], core_export, chosen_eps, real_prev),
        "val_metrics": evaluate_against_core_samples(X_val_pca, splits["y_val"], core_export, chosen_eps, real_prev),
        "test_metrics": evaluate_against_core_samples(X_test_pca, splits["y_test"], core_export, chosen_eps, real_prev),
    }


def main() -> None:
    parser = argparse.ArgumentParser(description="Entrenamiento modular DBSCAN (detección de fraude).")
    parser.add_argument("--eps", type=float, default=None, help="Valor fijo de epsilon.")
    parser.add_argument("--min-samples", type=int, default=None, help="Valor fijo de min_samples.")
    parser.add_argument("--n-components", type=int, default=N_PCA_COMPONENTS)
    parser.add_argument("--max-core-samples", type=int, default=MAX_CORE_SAMPLES_EXPORT)
    parser.add_argument("--random-state", type=int, default=DEFAULT_RANDOM_STATE)
    parser.add_argument("--skip-robustness", action="store_true", help="Preserva robustness.json existente.")
    args = parser.parse_args()

    t0 = time.perf_counter()
    csv_path = str(DEFAULT_CSV_PATH if DEFAULT_CSV_PATH.exists() else Path("creditcard.csv"))
    df_clean, cleaning_stats = load_and_clean_data(csv_path)

    primary = run_single_seed_pipeline(
        df_clean, args.random_state, args.eps, args.min_samples,
        args.n_components, args.max_core_samples, verbose=True,
    )

    for label, m in [("TRAIN", primary["train_metrics"]), ("VAL", primary["val_metrics"]), ("TEST", primary["test_metrics"])]:
        cm = m["confusion_matrix"]
        print(
            f"[{label}] P={m['precision']:.4f} R={m['recall']:.4f} F1={m['f1_score']:.4f} "
            f"AP={m['pr_auc']:.4f} | TP={cm['true_positives']} FP={cm['false_positives']} "
            f"FN={cm['false_negatives']} TN={cm['true_negatives']}"
        )

    if args.skip_robustness:
        robustness = load_existing_robustness(
            ARTIFACTS_DIR, args.random_state, primary["test_metrics"]["confusion_matrix"]
        )
    else:
        seeds = [args.random_state] + [s for s in ROBUSTNESS_SEEDS if s != args.random_state]
        robustness = run_multi_seed_robustness(
            df_clean, primary, seeds[:5], run_single_seed_pipeline,
            args.eps, args.min_samples, args.n_components, args.max_core_samples,
        )

    dataset_summary = build_dataset_summary(cleaning_stats, primary, args.n_components)
    charts_payload = build_charts_data(primary, robustness, dataset_summary, ARTIFACTS_DIR)
    save_all_artifacts(
        ARTIFACTS_DIR, primary, robustness, dataset_summary,
        charts_payload, args.n_components, args.random_state,
    )
    print(f"[TIMING] Completado en {time.perf_counter() - t0:.2f}s")


if __name__ == "__main__":
    main()
