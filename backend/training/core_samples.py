"""
Responsabilidad: Extrae y submuestrea de forma determinística los core samples de DBSCAN
para mantener el despliegue serverless ligero (máximo 5,000 puntos).
"""
import numpy as np


def subsample_core_samples(
    core_samples: np.ndarray,
    max_core_samples: int = 5000,
    random_state: int = 42,
) -> np.ndarray:
    """Reduce core_samples hasta `max_core_samples` usando una semilla fija."""
    n_total = core_samples.shape[0]
    if n_total <= max_core_samples:
        return core_samples
    rng = np.random.default_rng(random_state)
    indices = rng.choice(n_total, size=max_core_samples, replace=False)
    return core_samples[indices]
