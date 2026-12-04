"""
Responsabilidad: Serializa todos los artefactos de producción y evaluación en
backend/artifacts/ (.joblib, params.json, metrics.json, sample_transactions.json,
robustness.json, grid_search.csv/json y charts_data.json).
"""
import json
import platform
from pathlib import Path
from typing import Any, Dict, List

import joblib
import numpy as np
import pandas as pd
import sklearn


def export_test_samples(
    X_test: pd.DataFrame,
    y_test: pd.Series,
    output_path: Path,
    n_per_class: int = 5,
    random_state: int = 42,
) -> None:
    """Extrae 5 legítimas y 5 fraudes del conjunto de prueba para demo honesta."""
    fraudes_df = X_test[y_test == 1].sample(n=min(n_per_class, int((y_test == 1).sum())), random_state=random_state)
    legit_df = X_test[y_test == 0].sample(n=min(n_per_class, int((y_test == 0).sum())), random_state=random_state)

    samples: List[Dict[str, Any]] = []
    for _, s in legit_df.iterrows():
        row = {k: float(v) for k, v in s.to_dict().items()}
        row.update({"_true_label": "LEGÍTIMA", "_is_fraud_ground_truth": 0, "_split": "test"})
        samples.append(row)

    for _, s in fraudes_df.iterrows():
        row = {k: float(v) for k, v in s.to_dict().items()}
        row.update({"_true_label": "FRAUDE", "_is_fraud_ground_truth": 1, "_split": "test"})
        samples.append(row)

    with open(output_path, "w", encoding="utf-8") as f:
        json.dump(samples, f, indent=2, ensure_ascii=False)
    print(f"[EXPORT] {len(samples)} muestras de prueba guardadas en: {output_path}")


def build_dataset_summary(
    cleaning_stats: Dict[str, int],
    primary: Dict[str, Any],
    n_components: int,
) -> Dict[str, Any]:
    """Construye automáticamente el bloque dataset_summary para metrics.json y charts_data.json."""
    train_m = primary["train_metrics"]
    val_m = primary["val_metrics"]
    test_m = primary["test_metrics"]
    real_prev = primary["real_prevalence"]

    return {
        "source_file": "creditcard.csv (Kaggle / ULB)",
        "original_rows": cleaning_stats["original_rows"],
        "nulls_removed": cleaning_stats["nulls_removed"],
        "duplicates_removed": cleaning_stats["duplicates_removed"],
        "cleaned_total_rows": cleaning_stats["cleaned_total_rows"],
        "real_fraud_prevalence": round(real_prev, 6),
        "train_size": train_m["total_transactions"],
        "train_legit": train_m["actual_legit_count"],
        "train_fraud": train_m["actual_fraud_count"],
        "validation_size": val_m["total_transactions"],
        "validation_legit": val_m["actual_legit_count"],
        "validation_fraud": val_m["actual_fraud_count"],
        "test_size": test_m["total_transactions"],
        "test_legit": test_m["actual_legit_count"],
        "test_fraud": test_m["actual_fraud_count"],
        "unused_legit_rows": primary["unused_legit_count"],
        "scaling_method": "StandardScaler (ajustado solo en entrenamiento)",
        "dimensionality_reduction": f"PCA (30 dimensiones a {n_components} componentes, {primary['explained_var_pct']:.2f}% varianza)",
        "pca_explained_variance_pct": round(primary["explained_var_pct"], 2),
        "n_clusters_discovered": primary["n_clusters"],
        "n_noise_train": primary["n_noise_train"],
        "core_samples_total": primary["n_cores_total"],
        "core_samples_count": primary["n_cores_exported"],
    }


def save_all_artifacts(
    artifacts_dir: Path,
    primary: Dict[str, Any],
    robustness: Dict[str, Any],
    dataset_summary: Dict[str, Any],
    charts_payload: Dict[str, Any],
    n_components: int,
    random_state: int,
) -> None:
    """Guarda artefactos .joblib y todos los JSON/CSV en backend/artifacts/."""
    artifacts_dir.mkdir(parents=True, exist_ok=True)

    if primary.get("grid_df") is not None:
        primary["grid_df"].to_csv(artifacts_dir / "grid_search.csv", index=False)
        primary["grid_df"].to_json(artifacts_dir / "grid_search.json", orient="records", indent=2)

    export_test_samples(
        primary["X_test"],
        primary["y_test"],
        artifacts_dir / "sample_transactions.json",
        n_per_class=5,
        random_state=random_state,
    )

    if "summary_over_seeds" in robustness or not (artifacts_dir / "robustness.json").exists():
        with open(artifacts_dir / "robustness.json", "w", encoding="utf-8") as f:
            json.dump(robustness, f, indent=2, ensure_ascii=False)

    real_prev = primary["real_prevalence"]
    metrics_payload = {
        "algorithm": "DBSCAN (Unsupervised)",
        "evaluation_note": "Evaluado sobre transacciones no vistas durante el entrenamiento",
        "pr_auc_method": "sklearn.metrics.average_precision_score",
        "pr_auc_baseline_random": round(real_prev, 6),
        "pr_auc_baseline_note": f"Un modelo aleatorio tendría PR-AUC ≈ {real_prev:.6f} (prevalencia)",
        "selection_mode": primary["selection_mode"],
        "selection_criterion": "Máximo F1 en validación (desempate por PR-AUC average_precision_score)",
        "eps": primary["chosen_eps"],
        "min_samples": primary["chosen_min_samples"],
        "n_pca_components": n_components,
        "random_state": random_state,
        "real_fraud_prevalence": round(real_prev, 6),
        "train": primary["train_metrics"],
        "validation": primary["val_metrics"],
        "test": primary["test_metrics"],
        "robustness": robustness,
        "dataset_summary": dataset_summary,
    }

    joblib.dump(primary["scaler"], artifacts_dir / "scaler.joblib", compress=3)
    joblib.dump(primary["pca"], artifacts_dir / "pca.joblib", compress=3)
    joblib.dump(primary["core_samples_export"], artifacts_dir / "core_samples.joblib", compress=3)

    versions = {
        "python": platform.python_version(),
        "numpy": np.__version__,
        "scikit_learn": sklearn.__version__,
        "joblib": joblib.__version__,
    }
    params_payload = {
        "eps": primary["chosen_eps"],
        "min_samples": primary["chosen_min_samples"],
        "n_pca_components": n_components,
        "selection_mode": primary["selection_mode"],
        "num_total_core_samples": primary["n_cores_total"],
        "num_exported_core_samples": primary["n_cores_exported"],
        "random_state": random_state,
        "feature_names": primary["feature_names"],
        "versions": versions,
    }

    with open(artifacts_dir / "params.json", "w", encoding="utf-8") as f:
        json.dump(params_payload, f, indent=2, ensure_ascii=False)

    with open(artifacts_dir / "metrics.json", "w", encoding="utf-8") as f:
        json.dump(metrics_payload, f, indent=2, ensure_ascii=False)

    with open(artifacts_dir / "charts_data.json", "w", encoding="utf-8") as f:
        json.dump(charts_payload, f, separators=(",", ":"), ensure_ascii=False)

    charts_kb = (artifacts_dir / "charts_data.json").stat().st_size / 1024.0
    print(f"[EXPORT] Artefactos exportados en '{artifacts_dir}' | charts_data.json: {charts_kb:.1f} KB")
