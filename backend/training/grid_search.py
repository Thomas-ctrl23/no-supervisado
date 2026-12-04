"""
Responsabilidad: Ejecuta la búsqueda en rejilla (eps x min_samples) evaluando
exclusivamente sobre el conjunto de validación con los core samples exportados.
"""
from typing import Any, Dict, List, Tuple
import numpy as np
import pandas as pd

from core_samples import subsample_core_samples
from dbscan_safe import compute_neighbor_counts_chunked, fit_dbscan_memory_safe
from evaluation import evaluate_against_core_samples


def run_grid_search(
    X_train_pca: np.ndarray,
    X_val_pca: np.ndarray,
    y_val: pd.Series,
    eps_values: List[float],
    min_samples_values: List[int],
    real_prevalence: float,
    max_core_samples_export: int = 5000,
    random_state: int = 42,
    verbose: bool = True,
) -> Tuple[float, int, pd.DataFrame]:
    """Evalúa cada combinación (eps, min_samples) en validación; elige máximo F1 (desempate AP)."""
    rows: List[Dict[str, Any]] = []
    n_train = X_train_pca.shape[0]
    if verbose:
        print("\n" + "-" * 60)
        print("INICIANDO BÚSQUEDA EN REJILLA (EVALUACIÓN SOLO EN VALIDACIÓN)")
        print("-" * 60)

    for eps in eps_values:
        neighbor_counts = compute_neighbor_counts_chunked(X_train_pca, eps=eps)
        for ms in min_samples_values:
            core_samples, _, _, n_clusters, n_noise = fit_dbscan_memory_safe(
                X_train_pca,
                eps=eps,
                min_samples=ms,
                precomputed_neighbor_counts=neighbor_counts,
            )
            n_cores_total = int(core_samples.shape[0])
            core_samples_export = subsample_core_samples(
                core_samples,
                max_core_samples=max_core_samples_export,
                random_state=random_state,
            )

            val_m = evaluate_against_core_samples(
                X_val_pca, y_val, core_samples_export, eps=eps, real_prevalence=real_prevalence
            )
            row = {
                "eps": float(eps),
                "min_samples": int(ms),
                "n_clusters": int(n_clusters),
                "n_core_samples_total": n_cores_total,
                "n_core_samples_exported": int(core_samples_export.shape[0]),
                "n_noise_train": int(n_noise),
                "noise_pct_train": round(float(n_noise / n_train * 100.0), 2),
                "val_precision": val_m["precision"],
                "val_recall": val_m["recall"],
                "val_f1": val_m["f1_score"],
                "val_pr_auc": val_m["pr_auc"],
                "val_pr_auc_trapezoid": val_m["pr_auc_trapezoid"],
                "val_false_positive_rate": val_m["false_positive_rate"],
                "val_false_alarms_per_100k": val_m["estimated_false_alarms_per_100k_transactions"],
                "val_tp": val_m["confusion_matrix"]["true_positives"],
                "val_fp": val_m["confusion_matrix"]["false_positives"],
                "val_fn": val_m["confusion_matrix"]["false_negatives"],
                "val_tn": val_m["confusion_matrix"]["true_negatives"],
            }
            rows.append(row)
            if verbose:
                print(
                    f"[GRID] eps={eps:<4} ms={ms:<2} | clusters={n_clusters:<2} "
                    f"cores={n_cores_total:<5} noise={n_noise:<5} ({row['noise_pct_train']:>5.2f}%) | "
                    f"val_F1={row['val_f1']:.4f} val_AP={row['val_pr_auc']:.4f} "
                    f"val_FPR={row['val_false_positive_rate']:.4f}"
                )

    grid_df = pd.DataFrame(rows)
    valid_df = grid_df[grid_df["n_core_samples_exported"] > 0]
    ranking_df = valid_df if not valid_df.empty else grid_df
    best_row = ranking_df.sort_values(by=["val_f1", "val_pr_auc"], ascending=[False, False]).iloc[0]

    best_eps = float(best_row["eps"])
    best_ms = int(best_row["min_samples"])
    if verbose:
        print(f"\n[GRID] Mejor combinación en VALIDACIÓN: eps={best_eps}, min_samples={best_ms}")
    return best_eps, best_ms, grid_df
