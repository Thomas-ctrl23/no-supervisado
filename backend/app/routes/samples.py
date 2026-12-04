"""
Responsabilidad: Expone transacciones reales de prueba (/api/samples) para demostración.
"""
from typing import Any, Dict, List
from fastapi import APIRouter

from app.store import store

router = APIRouter(tags=["Muestras"])


@router.get("/samples")
@router.get("/api/samples")
def get_samples() -> List[Dict[str, Any]]:
    """Devuelve las muestras del conjunto de prueba almacenadas en sample_transactions.json."""
    return store.sample_transactions
