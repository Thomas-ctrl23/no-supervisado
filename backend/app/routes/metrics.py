"""
Responsabilidad: Expone las métricas de evaluación y robustez desde metrics.json (/api/metrics).
"""
from typing import Any, Dict
from fastapi import APIRouter, HTTPException

from app.store import store

router = APIRouter(tags=["Métricas"])


@router.get("/metrics")
@router.get("/api/metrics")
def get_metrics() -> Dict[str, Any]:
    """Devuelve las métricas evaluadas frente a Class (train, validation, test y robustez)."""
    if not store.metrics_data:
        raise HTTPException(status_code=404, detail="Métricas no disponibles")
    return store.metrics_data
