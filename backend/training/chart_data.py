"""
Responsabilidad: Construye backend/artifacts/charts_data.json (< 200 KB) con datos
precalculados para todas las gráficas de rendimiento, distancias, rejilla y robustez.
"""
import json
import sys
from pathlib import Path
from typing import Any, Dict, List, Optional

import numpy as np
import pandas as pd
from sklearn.metrics import average_precision_score, precision_recall_curve

BACKEND_DIR = Path(__file__).resolve().parent.parent
if str(BACKEND_DIR) not in sys.path:
    sys.path.insert(0, str(BACKEND_DIR))

from app.services.scoring import classify_pca_distances, compute_core_distances
from find_eps import compute_k_distance_curve


def _load_grid_rows(grid_df: Optional[pd.DataFrame], artifacts_dir: Path) -> List[Dict[str, Any]]:
    """Obtiene los registros de la rejilla desde memoria o desde artifacts/grid_search.json."""
    if grid_df is None and (artifacts_dir / "grid_search.json").exists():
        with open(artifacts_dir / "grid_search.json", "r", encoding="utf-8") as f:
            raw_rows = json.load(f)
    elif grid_df is not None:
        raw_rows = grid_df.to_dict(orient="records")
    else:
        raw_rows = []

    return [
        {
            "eps": float(r["eps"]),
            "min_samples": int(r["min_samples"]),
            "val_f1": float(r["val_f1"]),
            "val_precision": float(r["val_precision"]),
            "val_recall": float(r["val_recall"]),
            "val_fpr": float(r["val_false_positive_rate"]),
            "noise_pct": float(r["noise_pct_train"]),
            "n_core_samples": int(r["n_core_samples_total"]),
        }
        for r in raw_rows
    ]


def _build_pr_curve(y_test: np.ndarray, anomaly_scores: np.ndarray, max_points: int = 200) -> Dict[str, Any]:
    """Calcula y submuestrea la curva Precision-Recall de prueba (máx. 200 puntos)."""
    precision_arr, recall_arr, _ = precision_recall_curve(y_test, anomaly_scores)
    # Invertir para que recall avance en orden creciente de 0.0 a 1.0
    recall_asc = recall_arr[::-1]
    precision_asc = precision_arr[::-1]

    if len(recall_asc) > max_points:
        idx = np.linspace(0, len(recall_asc) - 1, max_points, dtype=int)
        recall_asc = recall_asc[idx]
        precision_asc = precision_asc[idx]

    return {
        "precision": [round(float(p), 4) for p in precision_asc],
        "recall": [round(float(r), 4) for r in recall_asc],
        "average_precision": round(float(average_precision_score(y_test, anomaly_scores)), 4),
        "baseline": round(float(np.mean(y_test)), 6),
    }


def _build_distance_histogram(
    test_distances: np.ndarray,
    y_test: np.ndarray,
    eps: float,
    n_bins: int = 40,
) -> Dict[str, Any]:
    """Construye histograma de 40 bins (último bin acumula la cola) para legítimas vs fraudes."""
    max_edge = round(max(eps * 2.5, float(np.percentile(test_distances, 99.0))), 2)
    bin_edges = np.linspace(0.0, max_edge, n_bins + 1)
    clipped = np.clip(test_distances, 0.0, max_edge - 1e-9)

    legit_counts, _ = np.histogram(clipped[y_test == 0], bins=bin_edges)
    fraud_counts, _ = np.histogram(clipped[y_test == 1], bins=bin_edges)

    return {
        "bin_edges": [round(float(e), 4) for e in bin_edges],
        "legit_counts": [int(c) for c in legit_counts],
        "fraud_counts": [int(c) for c in fraud_counts],
        "eps": float(eps),
    }


def _compact_split(m: Dict[str, Any]) -> Dict[str, Any]:
    return {
        "precision": m["precision"],
        "recall": m["recall"],
        "f1": m["f1_score"],
        "pr_auc": m["pr_auc"],
        "fpr": m["false_positive_rate"],
        "prevalence": m["prevalence"],
        "false_alarms_per_100k": m["estimated_false_alarms_per_100k_transactions"],
    }


def _compact_cm(cm: Dict[str, int]) -> Dict[str, int]:
    return {
        "tn": cm["true_negatives"],
        "fp": cm["false_positives"],
        "fn": cm["false_negatives"],
        "tp": cm["true_positives"],
    }


def build_charts_data(
    primary: Dict[str, Any],
    robustness: Dict[str, Any],
    dataset_summary: Dict[str, Any],
    artifacts_dir: Path,
) -> Dict[str, Any]:
    """Genera el diccionario completo para backend/artifacts/charts_data.json."""
    eps = primary["chosen_eps"]
    ms = primary["chosen_min_samples"]
    y_test_arr = primary["y_test"].to_numpy(dtype=int)

    test_distances = compute_core_distances(primary["X_test_pca"], primary["core_samples_export"])
    _, anomaly_scores = classify_pca_distances(test_distances, eps)

    train_m = primary["train_metrics"]
    val_m = primary["val_metrics"]
    test_m = primary["test_metrics"]

    return {
        "confusion_matrices": {
            "train": _compact_cm(train_m["confusion_matrix"]),
            "validation": _compact_cm(val_m["confusion_matrix"]),
            "test": _compact_cm(test_m["confusion_matrix"]),
        },
        "split_metrics": {
            "train": _compact_split(train_m),
            "validation": _compact_split(val_m),
            "test": _compact_split(test_m),
        },
        "pr_curve": _build_pr_curve(y_test_arr, anomaly_scores, max_points=200),
        "distance_histogram": _build_distance_histogram(test_distances, y_test_arr, eps=eps, n_bins=40),
        "grid_search": _load_grid_rows(primary.get("grid_df"), artifacts_dir),
        "k_distance": {
            "k": int(ms),
            "distances": compute_k_distance_curve(primary["X_train_pca"], min_samples=ms, max_points=300),
            "eps": float(eps),
        },
        "robustness": {
            "per_seed": robustness.get("per_seed_test_results", []),
            "summary_over_seeds": robustness.get("summary_over_seeds", {}),
            "bootstrap_ci_95": robustness.get("primary_seed_bootstrap_ci_95", {}),
        },
        "dataset_summary": dataset_summary,
    }
