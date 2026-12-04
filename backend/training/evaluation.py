"""
Responsabilidad: Calcula métricas de evaluación (precision, recall, F1, PR-AUC con
average_precision_score, matriz de confusión, FPR, falsas alarmas/100k y bootstrap 95%)
reutilizando la regla de decisión única de app.services.scoring.
"""
import sys
from pathlib import Path
from typing import Any, Dict

import numpy as np
import pandas as pd
from sklearn.metrics import (
    auc,
    average_precision_score,
    confusion_matrix,
    f1_score,
    precision_recall_curve,
    precision_score,
    recall_score,
)

BACKEND_DIR = Path(__file__).resolve().parent.parent
if str(BACKEND_DIR) not in sys.path:
    sys.path.insert(0, str(BACKEND_DIR))

from app.services.scoring import classify_pca_distances, compute_core_distances


def evaluate_against_core_samples(
    X_pca: np.ndarray,
    y_true: pd.Series,
    core_samples_export: np.ndarray,
    eps: float,
    real_prevalence: float,
) -> Dict[str, Any]:
    """Evalúa un conjunto proyectado con PCA usando exactamente los core samples exportados."""
    y_arr = y_true.to_numpy(dtype=int)
    min_distances = compute_core_distances(X_pca, core_samples_export)
    y_pred, anomaly_scores = classify_pca_distances(min_distances, eps)

    precision = float(precision_score(y_arr, y_pred, zero_division=0))
    recall = float(recall_score(y_arr, y_pred, zero_division=0))
    f1 = float(f1_score(y_arr, y_pred, zero_division=0))

    cm = confusion_matrix(y_arr, y_pred, labels=[0, 1])
    tn, fp, fn, tp = [int(v) for v in cm.ravel()]

    pr_auc_ap = float(average_precision_score(y_arr, anomaly_scores))
    precision_curve, recall_curve, _ = precision_recall_curve(y_arr, anomaly_scores)
    pr_auc_trapz = float(auc(recall_curve, precision_curve))

    prevalence = float(np.mean(y_arr))
    fpr = float(fp / (fp + tn)) if (fp + tn) > 0 else 0.0
    estimated_false_alarms_100k = float(fpr * (1.0 - real_prevalence) * 100000.0)

    return {
        "total_transactions": int(len(y_arr)),
        "actual_fraud_count": int(np.sum(y_arr == 1)),
        "actual_legit_count": int(np.sum(y_arr == 0)),
        "prevalence": round(prevalence, 6),
        "pr_auc_baseline_random": round(prevalence, 6),
        "pr_auc_baseline_note": f"Un modelo aleatorio tendría PR-AUC ≈ {prevalence:.6f} (prevalencia)",
        "precision": round(precision, 4),
        "recall": round(recall, 4),
        "f1_score": round(f1, 4),
        "pr_auc": round(pr_auc_ap, 4),
        "pr_auc_trapezoid": round(pr_auc_trapz, 4),
        "false_positive_rate": round(fpr, 6),
        "estimated_false_alarms_per_100k_transactions": round(estimated_false_alarms_100k, 2),
        "confusion_matrix": {
            "true_negatives": tn,
            "false_positives": fp,
            "false_negatives": fn,
            "true_positives": tp,
        },
    }


def compute_bootstrap_ci(
    cm: Dict[str, int],
    n_bootstrap: int = 1000,
    random_state: int = 42,
) -> Dict[str, Any]:
    """Calcula IC 95% por bootstrap (1,000 remuestreos) para precision y recall en prueba."""
    tn = cm["true_negatives"]
    fp = cm["false_positives"]
    fn = cm["false_negatives"]
    tp = cm["true_positives"]
    n_total = tn + fp + fn + tp

    probs = np.array([tn, fp, fn, tp], dtype=np.float64) / float(n_total)
    rng = np.random.default_rng(random_state)
    draws = rng.multinomial(n_total, probs, size=n_bootstrap)

    fp_b = draws[:, 1].astype(np.float64)
    fn_b = draws[:, 2].astype(np.float64)
    tp_b = draws[:, 3].astype(np.float64)

    prec_b = np.where((tp_b + fp_b) > 0, tp_b / (tp_b + fp_b), 0.0)
    rec_b = np.where((tp_b + fn_b) > 0, tp_b / (tp_b + fn_b), 0.0)

    prec_low, prec_high = np.percentile(prec_b, [2.5, 97.5])
    rec_low, rec_high = np.percentile(rec_b, [2.5, 97.5])

    return {
        "n_bootstrap": int(n_bootstrap),
        "precision": {
            "point_estimate": round(float(tp / (tp + fp)) if (tp + fp) > 0 else 0.0, 4),
            "ci_95_lower": round(float(prec_low), 4),
            "ci_95_upper": round(float(prec_high), 4),
            "bootstrap_std": round(float(np.std(prec_b, ddof=1)), 4),
        },
        "recall": {
            "point_estimate": round(float(tp / (tp + fn)) if (tp + fn) > 0 else 0.0, 4),
            "ci_95_lower": round(float(rec_low), 4),
            "ci_95_upper": round(float(rec_high), 4),
            "bootstrap_std": round(float(np.std(rec_b, ddof=1)), 4),
        },
    }
