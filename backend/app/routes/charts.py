"""
Responsabilidad: Sirve los datos precalculados para gráficas desde charts_data.json (/api/charts).
"""
from typing import Any, Dict
from fastapi import APIRouter, HTTPException

from app.config import CHARTS_NOT_FOUND_MSG
from app.store import store

router = APIRouter(tags=["Gráficas"])


@router.get("/charts")
@router.get("/api/charts")
def get_charts() -> Dict[str, Any]:
    """Devuelve los arreglos precalculados para visualizar rendimiento, distancias y robustez."""
    if not store.charts_data:
        raise HTTPException(status_code=404, detail=CHARTS_NOT_FOUND_MSG)
    return store.charts_data
