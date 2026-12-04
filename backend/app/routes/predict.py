"""
Responsabilidad: Endpoint de inferencia individual en tiempo real (/api/predict) con manejo HTTP 503.
"""
import numpy as np
from fastapi import APIRouter, HTTPException

from app.config import FEATURE_ORDER, MODEL_NOT_LOADED_MSG
from app.schemas import PredictionResult, TransactionFeatures
from app.services.scoring import score_raw_matrix
from app.store import store

router = APIRouter(tags=["Predicción"])


@router.post("/predict", response_model=PredictionResult)
@router.post("/api/predict", response_model=PredictionResult)
def predict_transaction(tx: TransactionFeatures) -> PredictionResult:
    """Evalúa una transacción individual aplicando StandardScaler + PCA + distancia a core samples."""
    if (
        not store.is_loaded
        or store.scaler is None
        or store.pca is None
        or store.core_samples is None
    ):
        raise HTTPException(
            status_code=503,
            detail=store.load_error or MODEL_NOT_LOADED_MSG,
        )

    data = tx.model_dump()
    matrix = np.array([[data[col] for col in FEATURE_ORDER]], dtype=np.float64)
    result = score_raw_matrix(
        matrix_30d=matrix,
        scaler=store.scaler,
        pca=store.pca,
        core_samples=store.core_samples,
        eps=store.eps,
    )[0]
    return PredictionResult(**result)
