"""
Responsabilidad: Centraliza rutas e hiperparámetros constantes del pipeline de entrenamiento.
"""
from pathlib import Path
from typing import List

TRAINING_DIR = Path(__file__).resolve().parent
BACKEND_DIR = TRAINING_DIR.parent
REPO_ROOT = BACKEND_DIR.parent
ARTIFACTS_DIR = BACKEND_DIR / "artifacts"
DOCS_DIR = REPO_ROOT / "docs"
DEFAULT_CSV_PATH = BACKEND_DIR / "creditcard.csv"

DEFAULT_RANDOM_STATE: int = 42
N_LEGIT_TRAIN: int = 20000
TRAIN_FRAUD_FRAC: float = 0.70
VAL_FRAUD_FRAC: float = 0.15
N_PCA_COMPONENTS: int = 10
MAX_CORE_SAMPLES_EXPORT: int = 5000

DEFAULT_EPS_GRID: List[float] = [1.5, 2.0, 2.5, 3.0, 3.5, 4.0, 4.5, 5.0, 6.0]
DEFAULT_MIN_SAMPLES_GRID: List[int] = [5, 10, 20]
ROBUSTNESS_SEEDS: List[int] = [42, 7, 123, 2024, 99]
N_BOOTSTRAP: int = 1000
