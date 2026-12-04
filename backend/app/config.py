"""
Responsabilidad: Centraliza constantes de negocio, lectura de CORS, resolución de
rutas de artefactos y el orden exacto de las 30 características de entrada.
"""
import os
from pathlib import Path
from typing import List, Optional

MODEL_NOT_LOADED_MSG = (
    "Modelo no cargado; ejecuta training/train.py y commitea backend/artifacts"
)
CHARTS_NOT_FOUND_MSG = (
    "Datos de gráficas no disponibles; ejecuta training/train.py para generar backend/artifacts/charts_data.json"
)

DEFAULT_EPS = 4.0
DEFAULT_MIN_SAMPLES = 20

FEATURE_ORDER: List[str] = [
    "Time", "V1", "V2", "V3", "V4", "V5", "V6", "V7", "V8", "V9",
    "V10", "V11", "V12", "V13", "V14", "V15", "V16", "V17", "V18", "V19",
    "V20", "V21", "V22", "V23", "V24", "V25", "V26", "V27", "V28", "Amount",
]


def get_allowed_origins() -> List[str]:
    """Lee y normaliza los orígenes CORS permitidos desde ALLOWED_ORIGINS."""
    raw = os.getenv("ALLOWED_ORIGINS", "*")
    origins = [origin.strip() for origin in raw.split(",") if origin.strip()]
    if not origins or "*" in origins:
        return ["*"]
    return origins


def resolve_artifacts_dir() -> Optional[Path]:
    """
    Localiza la carpeta artifacts/ en entorno local o Vercel sin crear directorios.
    """
    backend_root = Path(__file__).resolve().parent.parent
    candidates = [
        backend_root / "artifacts",
        Path("artifacts"),
        Path("backend/artifacts"),
    ]
    for candidate in candidates:
        if candidate.exists() and candidate.is_dir():
            return candidate
    return None
