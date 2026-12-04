"""
Responsabilidad: Valida que fit_dbscan_memory_safe() en modo por bloques produzca
resultados idénticos a sklearn.cluster.DBSCAN sobre una submuestra de 3,000 puntos.
"""
import json
import sys
from pathlib import Path
from typing import Any, Dict, List

CURRENT_DIR = Path(__file__).resolve().parent
if str(CURRENT_DIR) not in sys.path:
    sys.path.insert(0, str(CURRENT_DIR))

import numpy as np
from sklearn.cluster import DBSCAN
from sklearn.metrics import adjusted_rand_score

from config import ARTIFACTS_DIR, DEFAULT_CSV_PATH, DEFAULT_RANDOM_STATE
from data_loading import load_and_clean_data
from dbscan_safe import fit_dbscan_memory_safe
from preprocessing import fit_scaler_and_pca
from splitting import split_dataset_without_leakage


def run_validation(sample_size: int = 3000, random_state: int = DEFAULT_RANDOM_STATE) -> List[Dict[str, Any]]:
    """Compara core samples, etiquetas (ARI) y ruido frente a sklearn.cluster.DBSCAN."""
    ARTIFACTS_DIR.mkdir(parents=True, exist_ok=True)
    csv_path = str(DEFAULT_CSV_PATH if DEFAULT_CSV_PATH.exists() else Path("creditcard.csv"))

    df_clean, _ = load_and_clean_data(csv_path)
    splits = split_dataset_without_leakage(df_clean, random_state=random_state)
    X_train_pca, _, _, _ = fit_scaler_and_pca(splits["X_train"], n_components=10, random_state=random_state)

    rng = np.random.default_rng(random_state)
    idx = np.sort(rng.choice(X_train_pca.shape[0], size=min(sample_size, X_train_pca.shape[0]), replace=False))
    X_sub = X_train_pca[idx]

    results: List[Dict[str, Any]] = []
    print("\n" + "=" * 86)
    print(f"VALIDACIÓN EXACTA: sklearn.cluster.DBSCAN vs fit_dbscan_memory_safe (N={len(X_sub)})")
    print("=" * 86)
    for eps in [1.0, 1.5, 2.0, 2.5]:
        for ms in [10, 20]:
            sk = DBSCAN(eps=eps, min_samples=ms, metric="euclidean", n_jobs=-1).fit(X_sub)
            sk_cores = set(int(i) for i in sk.core_sample_indices_)
            sk_noise = int(np.sum(sk.labels_ == -1))

            _, ch_core_idx, ch_labels, ch_clusters, ch_noise = fit_dbscan_memory_safe(
                X_sub, eps=eps, min_samples=ms, chunk_size=512, force_chunked=True
            )
            ch_cores = set(int(i) for i in ch_core_idx)
            ari = float(adjusted_rand_score(sk.labels_, ch_labels))
            exact_labels = bool(np.array_equal(sk.labels_, ch_labels))

            rec = {
                "eps": float(eps),
                "min_samples": int(ms),
                "sample_size": int(len(X_sub)),
                "sklearn_core_count": len(sk_cores),
                "chunked_core_count": len(ch_cores),
                "core_indices_exact_match": sk_cores == ch_cores,
                "core_symmetric_diff_count": len(sk_cores.symmetric_difference(ch_cores)),
                "sklearn_noise_count": sk_noise,
                "chunked_noise_count": ch_noise,
                "noise_exact_match": sk_noise == ch_noise,
                "adjusted_rand_score": round(ari, 8),
                "exact_label_ids_match": exact_labels,
                "chunked_clusters": int(ch_clusters),
            }
            results.append(rec)
            print(
                f"eps={eps:.1f} ms={ms:2d} | cores={len(ch_cores):4d} eq={str(sk_cores == ch_cores):5} | "
                f"noise={ch_noise:4d} eq={str(sk_noise == ch_noise):5} | ARI={ari:.6f} exact={exact_labels}"
            )

    with open(ARTIFACTS_DIR / "validate_dbscan.json", "w", encoding="utf-8") as f:
        json.dump(results, f, indent=2, ensure_ascii=False)
    return results


if __name__ == "__main__":
    run_validation()
