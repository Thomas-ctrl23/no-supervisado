"""
Responsabilidad: Implementación única de la regla de decisión DBSCAN (scaler + PCA +
distancia euclidiana al core sample más cercano), compartida entre API y entrenamiento.
"""
from typing import Any, Dict, List, Tuple
import numpy as np
from sklearn.metrics import pairwise_distances_argmin_min


def compute_core_distances(
    features_pca: np.ndarray,
    core_samples: np.ndarray,
) -> np.ndarray:
    """
    Calcula la distancia euclidiana mínima desde cada punto en espacio PCA
    hasta el core sample más cercano.
    """
    if core_samples is None or core_samples.shape[0] == 0:
        return np.full(shape=(features_pca.shape[0],), fill_value=np.inf, dtype=np.float64)

    _, min_distances = pairwise_distances_argmin_min(
        features_pca, core_samples, metric="euclidean"
    )
    return min_distances.astype(np.float64)


def classify_pca_distances(
    distances: np.ndarray,
    eps: float,
) -> Tuple[np.ndarray, np.ndarray]:
    """
    Regla única de decisión DBSCAN:
    - distancia <= eps -> LEGÍTIMA (0)
    - distancia > eps  -> FRAUDE (1)
    Devuelve (y_pred, anomaly_scores) con anomaly_score = distancia / eps.
    """
    is_fraud = (distances > eps).astype(int)
    anomaly_scores = np.where(np.isfinite(distances), distances / eps, 2.0)
    return is_fraud, anomaly_scores


def score_raw_matrix(
    matrix_30d: np.ndarray,
    scaler: Any,
    pca: Any,
    core_samples: np.ndarray,
    eps: float,
) -> List[Dict[str, Any]]:
    """
    Transforma transacciones crudas (30 variables) con StandardScaler + PCA,
    calcula su distancia al core sample más cercano y devuelve el veredicto.
    """
    scaled = scaler.transform(matrix_30d)
    pca_proj = pca.transform(scaled)
    distances = compute_core_distances(pca_proj, core_samples)
    y_pred, anomaly_scores = classify_pca_distances(distances, eps)

    results: List[Dict[str, Any]] = []
    for dist, fraud_flag, score in zip(distances, y_pred, anomaly_scores):
        is_fraud = bool(fraud_flag == 1)
        results.append(
            {
                "is_fraud": is_fraud,
                "label": "FRAUDE" if is_fraud else "LEGÍTIMA",
                "anomaly_score": round(float(score), 4),
                "distance_to_nearest_core": round(float(dist), 4),
                "eps": float(eps),
            }
        )
    return results
