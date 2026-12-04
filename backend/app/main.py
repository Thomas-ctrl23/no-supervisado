"""
Responsabilidad: Construye y configura la instancia FastAPI (CORS y registro de routers).
"""
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.config import get_allowed_origins
from app.routes import charts, health, metrics, predict, samples


def create_app() -> FastAPI:
    """Crea la aplicación FastAPI con CORS y todas las rutas activas."""
    application = FastAPI(
        title="API Detección de Fraude con DBSCAN",
        description="Servicio Serverless de inferencia no supervisada",
        version="2.0.0",
    )

    origins = get_allowed_origins()
    allow_credentials = "*" not in origins

    application.add_middleware(
        CORSMiddleware,
        allow_origins=origins,
        allow_credentials=allow_credentials,
        allow_methods=["*"],
        allow_headers=["*"],
    )

    application.include_router(health.router)
    application.include_router(metrics.router)
    application.include_router(samples.router)
    application.include_router(predict.router)
    application.include_router(charts.router)

    return application
