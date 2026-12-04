"""
Responsabilidad: Implementa DBSCAN seguro en memoria mediante cálculo exacto por bloques
para evitar MemoryError en radios eps grandes, equivalente bit a bit a sklearn.cluster.DBSCAN.
"""
import gc
from typing import Optional, Tuple
import numpy as np
from sklearn.cluster import DBSCAN
from sklearn.metrics import pairwise_distances


def compute_neighbor_counts_chunked(
    X_pca: np.ndarray,
    eps: float,
    chunk_size: int = 1024,
) -> np.ndarray:
    """Cuenta vecinos dentro de radio `eps` por bloques de memoria constante."""
    n = X_pca.shape[0]
    neighbor_counts = np.zeros(n, dtype=np.int32)
    for start in range(0, n, chunk_size):
        end = min(start + chunk_size, n)
        dists = pairwise_distances(X_pca[start:end], X_pca, metric="euclidean")
        neighbor_counts[start:end] = np.sum(dists <= eps, axis=1)
    return neighbor_counts


def fit_dbscan_chunked(
    X_pca: np.ndarray,
    eps: float,
    min_samples: int,
    chunk_size: int = 1024,
    precomputed_neighbor_counts: Optional[np.ndarray] = None,
) -> Tuple[np.ndarray, np.ndarray, np.ndarray, int, int]:
    """Calcula exactamente core_samples, core_indices, labels, n_clusters y n_noise por bloques."""
    n = X_pca.shape[0]
    neighbor_counts = (
        precomputed_neighbor_counts
        if precomputed_neighbor_counts is not None
        else compute_neighbor_counts_chunked(X_pca, eps=eps, chunk_size=chunk_size)
    )

    core_mask = neighbor_counts >= min_samples
    core_indices = np.where(core_mask)[0]
    core_samples = X_pca[core_indices]

    n_cores = len(core_indices)
    core_labels = np.full(n_cores, -1, dtype=np.int32)
    cluster_id = 0

    for i in range(n_cores):
        if core_labels[i] != -1:
            continue
        core_labels[i] = cluster_id
        frontier = np.array([i], dtype=np.int32)

        while len(frontier) > 0:
            unvisited = np.where(core_labels == -1)[0]
            if len(unvisited) == 0:
                break

            reached_parts = []
            if len(unvisited) <= len(frontier):
                for u_start in range(0, len(unvisited), chunk_size):
                    u_batch = unvisited[u_start:u_start + chunk_size]
                    d_mat = pairwise_distances(core_samples[u_batch], core_samples[frontier], metric="euclidean")
                    mask = np.any(d_mat <= eps, axis=1)
                    if np.any(mask):
                        reached_parts.append(u_batch[mask])
            else:
                flags = np.zeros(len(unvisited), dtype=bool)
                for f_start in range(0, len(frontier), chunk_size):
                    f_batch = frontier[f_start:f_start + chunk_size]
                    d_mat = pairwise_distances(core_samples[f_batch], core_samples[unvisited], metric="euclidean")
                    flags |= np.any(d_mat <= eps, axis=0)
                if np.any(flags):
                    reached_parts.append(unvisited[flags])

            if reached_parts:
                newly_reached = np.concatenate(reached_parts)
                core_labels[newly_reached] = cluster_id
                frontier = newly_reached
            else:
                frontier = np.empty(0, dtype=np.int32)
        cluster_id += 1

    labels = np.full(n, -1, dtype=np.int32)
    labels[core_indices] = core_labels

    non_core = np.where(~core_mask)[0]
    if n_cores > 0 and len(non_core) > 0:
        max_sentinel = np.iinfo(np.int32).max
        for nc_start in range(0, len(non_core), chunk_size):
            batch_nc = non_core[nc_start:nc_start + chunk_size]
            within_eps = pairwise_distances(X_pca[batch_nc], core_samples, metric="euclidean") <= eps
            has_core = np.any(within_eps, axis=1)
            if np.any(has_core):
                masked = np.where(within_eps, core_labels[None, :], max_sentinel)
                labels[batch_nc[has_core]] = np.min(masked, axis=1)[has_core]

    return core_samples, core_indices, labels, int(cluster_id), int(np.sum(labels == -1))


def fit_dbscan_memory_safe(
    X_train_pca: np.ndarray,
    eps: float,
    min_samples: int,
    chunk_size: int = 1024,
    force_chunked: bool = False,
    precomputed_neighbor_counts: Optional[np.ndarray] = None,
) -> Tuple[np.ndarray, np.ndarray, np.ndarray, int, int]:
    """Ejecuta sklearn DBSCAN y recurre a bloques ante MemoryError o radios eps grandes."""
    use_chunked = (
        force_chunked
        or precomputed_neighbor_counts is not None
        or (X_train_pca.shape[0] > 10000 and eps >= 3.5)
    )
    if not use_chunked:
        try:
            db = DBSCAN(eps=eps, min_samples=min_samples, metric="euclidean", n_jobs=-1).fit(X_train_pca)
            labels = db.labels_.copy()
            core_indices = db.core_sample_indices_.copy()
            core_samples = db.components_.copy()
            n_clusters = len(set(labels)) - (1 if -1 in labels else 0)
            n_noise = int(np.sum(labels == -1))
            del db
            gc.collect()
            return core_samples, core_indices, labels, n_clusters, n_noise
        except MemoryError:
            gc.collect()

    return fit_dbscan_chunked(
        X_train_pca,
        eps=eps,
        min_samples=min_samples,
        chunk_size=chunk_size,
        precomputed_neighbor_counts=precomputed_neighbor_counts,
    )
