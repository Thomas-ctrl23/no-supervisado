"""
Responsabilidad: Calcula la curva k-distance (NearestNeighbors) sobre entrenamiento
y genera el gráfico del codo en docs/k_distance_plot.png usando el eps de params.json.
"""
import argparse
import json
import sys
from pathlib import Path
from typing import List, Tuple

CURRENT_DIR = Path(__file__).resolve().parent
if str(CURRENT_DIR) not in sys.path:
    sys.path.insert(0, str(CURRENT_DIR))

import matplotlib.pyplot as plt
import numpy as np
from sklearn.neighbors import NearestNeighbors

from config import ARTIFACTS_DIR, DEFAULT_CSV_PATH, DEFAULT_RANDOM_STATE, DOCS_DIR
from data_loading import load_and_clean_data
from preprocessing import fit_scaler_and_pca
from splitting import split_dataset_without_leakage


def load_chosen_params(default_eps: float = 4.0, default_min_samples: int = 20) -> Tuple[float, int]:
    """Lee eps y min_samples elegidos desde artifacts/params.json si existen."""
    params_path = ARTIFACTS_DIR / "params.json"
    if params_path.exists():
        with open(params_path, "r", encoding="utf-8") as f:
            params = json.load(f)
            eps = float(params.get("eps", default_eps))
            ms = int(params.get("min_samples", default_min_samples))
            print(f"[FIND_EPS] Parámetros leídos de params.json: eps={eps}, min_samples={ms}")
            return eps, ms
    return default_eps, default_min_samples


def compute_k_distance_curve(
    X_train_pca: np.ndarray,
    min_samples: int,
    max_points: int = 300,
) -> List[float]:
    """Calcula distancias ordenadas al k-ésimo vecino y las submuestrea para charts_data.json."""
    nbrs = NearestNeighbors(n_neighbors=min_samples, metric="euclidean", n_jobs=-1)
    nbrs.fit(X_train_pca)
    distances, _ = nbrs.kneighbors(X_train_pca)
    sorted_dists = np.sort(distances[:, -1])

    if len(sorted_dists) > max_points:
        idx = np.linspace(0, len(sorted_dists) - 1, max_points, dtype=int)
        sorted_dists = sorted_dists[idx]

    return [round(float(v), 4) for v in sorted_dists]


def generate_k_distance_plot(
    eps_reference: float,
    min_samples: int,
    output_img: Path = DOCS_DIR / "k_distance_plot.png",
    random_state: int = DEFAULT_RANDOM_STATE,
) -> None:
    """Genera y guarda docs/k_distance_plot.png sobre el conjunto de entrenamiento."""
    output_img.parent.mkdir(parents=True, exist_ok=True)
    csv_path = DEFAULT_CSV_PATH if DEFAULT_CSV_PATH.exists() else Path("creditcard.csv")

    df_clean, _ = load_and_clean_data(str(csv_path))
    splits = split_dataset_without_leakage(df_clean, random_state=random_state)
    X_train_pca, _, _, _ = fit_scaler_and_pca(
        splits["X_train"], n_components=10, random_state=random_state
    )

    print(f"[FIND_EPS] Calculando distancias al vecino k={min_samples}...")
    nbrs = NearestNeighbors(n_neighbors=min_samples, metric="euclidean", n_jobs=-1)
    nbrs.fit(X_train_pca)
    distances, _ = nbrs.kneighbors(X_train_pca)
    k_distances = np.sort(distances[:, -1])

    plt.figure(figsize=(10, 6))
    plt.plot(k_distances, color="#2563EB", linewidth=1.5, label=f"k-distancia (k={min_samples})")
    plt.axhline(y=eps_reference, color="#DC2626", linestyle="--", linewidth=1.5, label=f"eps elegido = {eps_reference}")
    plt.title("Método del Codo (k-distance plot) para DBSCAN - Entrenamiento", fontsize=14, fontweight="bold")
    plt.xlabel("Puntos ordenados por distancia", fontsize=12)
    plt.ylabel(f"Distancia al {min_samples}-ésimo vecino (Epsilon)", fontsize=12)
    plt.grid(True, linestyle=":", alpha=0.6)
    plt.legend(fontsize=11)
    plt.tight_layout()
    plt.savefig(output_img, dpi=300)
    plt.close()
    print(f"[FIND_EPS] Gráfico guardado en: {output_img}")


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description="Genera el gráfico k-distance para DBSCAN.")
    parser.add_argument("--eps", type=float, default=None, help="Línea eps (por defecto lee params.json).")
    parser.add_argument("--min-samples", type=int, default=None, help="Vecino k (por defecto lee params.json).")
    args = parser.parse_args()

    saved_eps, saved_ms = load_chosen_params()
    generate_k_distance_plot(
        eps_reference=args.eps if args.eps is not None else saved_eps,
        min_samples=args.min_samples if args.min_samples is not None else saved_ms,
    )
