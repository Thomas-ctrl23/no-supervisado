"""
Responsabilidad: Endpoint de salud del servicio (/api/health y alias) sin depender de otros routers.
"""
from fastapi import APIRouter

from app.config import MODEL_NOT_LOADED_MSG
from app.schemas import HealthResponse
from app.store import store

router = APIRouter(tags=["Salud"])


@router.get("/", response_model=HealthResponse)
@router.get("/health", response_model=HealthResponse)
@router.get("/api/health", response_model=HealthResponse)
def health() -> HealthResponse:
    """Devuelve el estado actual de carga de artefactos y parámetros básicos."""
    return HealthResponse(
        status="ok" if store.is_loaded else "unavailable",
        message=(
            "DBSCAN Fraud Detection Serverless Engine Activo"
            if store.is_loaded
            else (store.load_error or MODEL_NOT_LOADED_MSG)
        ),
        model_loaded=store.is_loaded,
        num_core_samples=len(store.core_samples) if store.core_samples is not None else 0,
        eps=store.eps,
    )
