"""
Responsabilidad: Carga única en memoria de artefactos del modelo (.joblib y .json),
validación de versiones de runtime y control estricto de estado is_loaded / load_error.
"""
import json
import logging
import platform
from pathlib import Path
from typing import Any, Dict, List, Optional

import joblib
import numpy as np
import sklearn

from app.config import (
    DEFAULT_EPS,
    DEFAULT_MIN_SAMPLES,
    MODEL_NOT_LOADED_MSG,
    resolve_artifacts_dir,
)

logger = logging.getLogger("dbscan_fraud_api")
if not logger.handlers:
    logging.basicConfig(level=logging.INFO, format="[%(levelname)s] %(message)s")


class ModelStore:
    """Contenedor singleton para los artefactos del modelo y datos estáticos de la API."""

    def __init__(self) -> None:
        self.scaler = None
        self.pca = None
        self.core_samples: Optional[np.ndarray] = None
        self.eps: float = DEFAULT_EPS
        self.min_samples: int = DEFAULT_MIN_SAMPLES
        self.metrics_data: Dict[str, Any] = {}
        self.sample_transactions: List[Dict[str, Any]] = []
        self.charts_data: Optional[Dict[str, Any]] = None
        self.artifacts_dir: Optional[Path] = None
        self.is_loaded: bool = False
        self.load_error: Optional[str] = None
        self._load()

    def _check_runtime_compatibility(self, params: Dict[str, Any]) -> None:
        """Advierte si scikit-learn o Python difieren respecto al entrenamiento."""
        versions = params.get("versions", {})
        trained_sklearn = versions.get("scikit_learn")
        installed_sklearn = sklearn.__version__

        if trained_sklearn and trained_sklearn != installed_sklearn:
            logger.warning(
                "Incompatibilidad potencial de scikit-learn: entrenado con %s, ejecutando %s.",
                trained_sklearn,
                installed_sklearn,
            )

        trained_python = versions.get("python")
        installed_python = platform.python_version()
        if trained_python:
            trained_mm = ".".join(trained_python.split(".")[:2])
            installed_mm = ".".join(installed_python.split(".")[:2])
            if trained_mm != installed_mm:
                logger.warning(
                    "Versión de Python distinta al entrenamiento: entrenado en %s, ejecutando en %s.",
                    trained_python,
                    installed_python,
                )

    def _load_optional_json(self, path: Path) -> Any:
        if not path.exists():
            return None
        try:
            with open(path, "r", encoding="utf-8") as f:
                return json.load(f)
        except Exception as exc:
            logger.warning("No se pudo leer %s: %s", path.name, exc)
            return None

    def _load(self) -> None:
        artifacts_dir = resolve_artifacts_dir()
        self.artifacts_dir = artifacts_dir
        if artifacts_dir is None:
            self.is_loaded = False
            self.load_error = MODEL_NOT_LOADED_MSG
            logger.error("No se encontró backend/artifacts/. %s", MODEL_NOT_LOADED_MSG)
            return

        params = self._load_optional_json(artifacts_dir / "params.json")
        if isinstance(params, dict):
            self.eps = float(params.get("eps", DEFAULT_EPS))
            self.min_samples = int(params.get("min_samples", DEFAULT_MIN_SAMPLES))
            self._check_runtime_compatibility(params)
        else:
            logger.warning("No se encontró params.json válido en %s", artifacts_dir)

        metrics = self._load_optional_json(artifacts_dir / "metrics.json")
        if isinstance(metrics, dict):
            self.metrics_data = metrics

        samples = self._load_optional_json(artifacts_dir / "sample_transactions.json")
        if isinstance(samples, list):
            self.sample_transactions = samples

        charts = self._load_optional_json(artifacts_dir / "charts_data.json")
        if isinstance(charts, dict):
            self.charts_data = charts

        scaler_file = artifacts_dir / "scaler.joblib"
        pca_file = artifacts_dir / "pca.joblib"
        cores_file = artifacts_dir / "core_samples.joblib"

        missing = [f.name for f in (scaler_file, pca_file, cores_file) if not f.exists()]
        if missing:
            self.is_loaded = False
            self.load_error = f"{MODEL_NOT_LOADED_MSG} (faltan: {', '.join(missing)})"
            logger.error(self.load_error)
            return

        try:
            self.scaler = joblib.load(scaler_file)
            self.pca = joblib.load(pca_file)
            self.core_samples = joblib.load(cores_file)

            if self.core_samples is None or len(self.core_samples) == 0:
                raise ValueError("El archivo core_samples.joblib está vacío.")

            self.is_loaded = True
            self.load_error = None
            logger.info(
                "Artefactos DBSCAN cargados (%d core samples, eps=%s).",
                self.core_samples.shape[0],
                self.eps,
            )
        except Exception as exc:
            self.scaler = None
            self.pca = None
            self.core_samples = None
            self.is_loaded = False
            self.load_error = f"{MODEL_NOT_LOADED_MSG} (error al cargar: {exc})"
            logger.exception("Error al deserializar artefactos .joblib")


store = ModelStore()
