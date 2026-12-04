"""
Responsabilidad: Ajusta StandardScaler y PCA(10) únicamente sobre entrenamiento y
transforma los conjuntos no vistos de validación y prueba.
"""
from typing import Tuple
import numpy as np
import pandas as pd
from sklearn.decomposition import PCA
from sklearn.preprocessing import StandardScaler


def fit_scaler_and_pca(
    X_train: pd.DataFrame,
    n_components: int = 10,
    random_state: int = 42,
) -> Tuple[np.ndarray, StandardScaler, PCA, float]:
    """Ajusta StandardScaler y PCA(n_components) solo en entrenamiento."""
    scaler = StandardScaler()
    X_scaled = scaler.fit_transform(X_train.to_numpy(dtype=np.float64))

    pca = PCA(n_components=n_components, random_state=random_state)
    X_pca = pca.fit_transform(X_scaled)

    explained_var_pct = float(np.sum(pca.explained_variance_ratio_) * 100.0)
    print(f"[PREPROCESS] Varianza explicada PCA({n_components}): {explained_var_pct:.2f}%")
    return X_pca, scaler, pca, explained_var_pct


def transform_with_scaler_pca(
    X: pd.DataFrame,
    scaler: StandardScaler,
    pca: PCA,
) -> np.ndarray:
    """Transforma validación o prueba usando scaler y PCA ya ajustados."""
    X_scaled = scaler.transform(X.to_numpy(dtype=np.float64))
    return pca.transform(X_scaled)
