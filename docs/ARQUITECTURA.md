# Arquitectura del Sistema de Detección de Fraude con DBSCAN

Este documento describe la organización modular del monorepo (`backend/` y `frontend/`), diseñada bajo el principio de responsabilidad única (*Single Responsibility Principle*) y optimizada para despliegue serverless en **Vercel**.

---

## 1. Flujo General del Pipeline

```text
creditcard.csv (284,807 filas)
  │
  ▼ [training/data_loading.py] Limpieza (0 nulos, -1,081 duplicados -> 283,726 filas, 473 fraudes)
  │
  ▼ [training/splitting.py] División estratificada ANTES de escalar (sin fuga de datos)
  │     ├── Train:      20,331 (20,000 legítimas + 331 fraudes)
  │     ├── Validation: 42,589 (42,518 legítimas +  71 fraudes, ~0.17%)
  │     └── Test:       42,589 (42,518 legítimas +  71 fraudes, ~0.17%)
  │
  ▼ [training/preprocessing.py] Ajuste exclusivo sobre Train: StandardScaler -> PCA(10) (51.52% var.)
  │
  ▼ [training/dbscan_safe.py + grid_search.py] DBSCAN seguro en memoria (ε=4.0, min_samples=20)
  │
  ▼ [training/core_samples.py] Selección uniforme máx. 5,000 de 19,824 core samples
  │
  ▼ [training/evaluation.py + robustness.py + chart_data.py + export_artifacts.py]
  │     └── backend/artifacts/:
  │           scaler.joblib, pca.joblib, core_samples.joblib,
  │           params.json, metrics.json, charts_data.json,
  │           grid_search.csv/json, robustness.json, sample_transactions.json
  │
  ▼ [backend/app/store.py + services/scoring.py + routes/*] API FastAPI (/api/health, /api/predict, /api/metrics, /api/samples, /api/charts)
  │
  ▼ [frontend/src/*] Dashboard Next.js 14 + Recharts (Analizador individual, Métricas con 6 sub-pestañas, ¿Cómo Funciona?)
```

---

## 2. Árbol de Carpetas

```text
machine/
├── backend/
│   ├── api/
│   │   ├── __init__.py
│   │   └── index.py              # Entrypoint ASGI mínimo para Vercel/Uvicorn
│   ├── app/
│   │   ├── __init__.py
│   │   ├── config.py             # Constantes, orden de features y resolución de rutas/CORS
│   │   ├── main.py               # Factory create_app() + CORS + registro de routers
│   │   ├── schemas.py            # Contratos Pydantic (sin endpoints por lote)
│   │   ├── store.py              # ModelStore singleton + validación de versiones
│   │   ├── routes/
│   │   │   ├── __init__.py
│   │   │   ├── charts.py         # GET /api/charts y /charts
│   │   │   ├── health.py         # GET /api/health, /health y /
│   │   │   ├── metrics.py        # GET /api/metrics y /metrics
│   │   │   ├── predict.py        # POST /api/predict y /predict (503 si no hay modelo)
│   │   │   └── samples.py        # GET /api/samples y /samples
│   │   └── services/
│   │       ├── __init__.py
│   │       └── scoring.py        # Cálculo compartido distancia al core sample más cercano
│   ├── artifacts/                # Artefactos preentrenados ligeros para producción
│   ├── training/
│   │   ├── __init__.py
│   │   ├── chart_data.py         # Generación de charts_data.json (< 200 KB)
│   │   ├── config.py             # Hiperparámetros por defecto, rejilla y semillas
│   │   ├── core_samples.py       # Submuestreo uniforme reproducible (máx. 5,000)
│   │   ├── data_loading.py       # Carga de creditcard.csv y limpieza de nulos/duplicados
│   │   ├── dbscan_safe.py        # Implementación DBSCAN en bloques O(N·B)
│   │   ├── evaluation.py         # Métricas por split usando app.services.scoring
│   │   ├── export_artifacts.py   # Escritura atómica de .joblib, .json y .csv
│   │   ├── find_eps.py           # Curva k-distance para inspección del codo y PNG
│   │   ├── grid_search.py        # Búsqueda de hiperparámetros en Validación
│   │   ├── preprocessing.py      # Ajuste de StandardScaler + PCA(10) sobre Train
│   │   ├── robustness.py         # Evaluación en 5 semillas + Bootstrap IC 95%
│   │   ├── splitting.py          # Particiones estratificadas sin fuga de datos
│   │   ├── train.py              # Orquestador CLI del pipeline de entrenamiento
│   │   └── validate_dbscan.py    # Prueba de equivalencia exacta contra sklearn DBSCAN
│   ├── requirements.txt          # Dependencias mínimas de producción (Vercel)
│   ├── requirements-train.txt    # Dependencias completas de entrenamiento local
│   └── vercel.json               # Empaquetado serverless (incluye app/** y artifacts/**)
├── frontend/
│   └── src/
│       ├── app/
│       │   ├── globals.css
│       │   ├── layout.tsx        # Layout raíz App Router
│       │   └── page.tsx          # Composición de las 3 pestañas principales (< 80 líneas)
│       ├── components/
│       │   ├── analyzer/         # Formulario individual, muestras, panel V1-V28, veredicto e historial
│       │   ├── how-it-works/     # Explicación teórica de PCA + DBSCAN + regla de ε
│       │   ├── layout/           # Encabezado con estado 503 y navegación principal
│       │   ├── metrics/          # 6 sub-pestañas interactivas con Recharts 2.15.1
│       │   └── ui/               # Card, Badge, Spinner y ErrorAlert reutilizables
│       ├── hooks/                # usePrediction, useMetrics, useCharts, useSamples
│       └── lib/                  # types.ts, constants.ts, format.ts, api.ts
├── docs/
│   ├── ARQUITECTURA.md
│   └── k_distance_plot.png
└── README.md
```

---

## 3. Responsabilidades y Dependencias por Archivo

### Backend Producción (`backend/api/` y `backend/app/`)

| Archivo | Responsabilidad | Qué importa / usa |
| :--- | :--- | :--- |
| `backend/api/index.py` | Punto de entrada ASGI para Vercel y Uvicorn | `app.main.create_app` |
| `backend/app/config.py` | Constantes del modelo, lista `FEATURE_ORDER`, orígenes CORS y ruta de artefactos | `os`, `pathlib` |
| `backend/app/schemas.py` | Modelos Pydantic de entrada/salida (`TransactionFeatures`, `PredictionResult`, `HealthResponse`) | `pydantic` |
| `backend/app/services/scoring.py` | Proyección en PCA y cálculo de distancia euclidiana mínima contra core samples | `numpy`, `sklearn.metrics.pairwise_distances_argmin_min` |
| `backend/app/store.py` | Carga singleton de artefactos `.joblib` y `.json`, chequeo de versiones y estado de salud | `joblib`, `json`, `sklearn`, `app.config` |
| `backend/app/routes/health.py` | Endpoints `GET /api/health`, `/health` y `/` | `fastapi`, `app.schemas`, `app.store` |
| `backend/app/routes/metrics.py` | Endpoints `GET /api/metrics` y `/metrics` | `fastapi`, `app.store` |
| `backend/app/routes/samples.py` | Endpoints `GET /api/samples` y `/samples` | `fastapi`, `app.store` |
| `backend/app/routes/charts.py` | Endpoints `GET /api/charts` y `/charts` | `fastapi`, `app.store` |
| `backend/app/routes/predict.py` | Endpoints `POST /api/predict` y `/predict` (HTTP 503 si no hay artefactos) | `fastapi`, `numpy`, `app.schemas`, `app.services.scoring`, `app.store` |
| `backend/app/main.py` | Ensambla la instancia `FastAPI`, middleware CORS y los 5 routers | `fastapi`, `app.config`, `app.routes.*` |

### Backend Entrenamiento (`backend/training/`)

| Archivo | Responsabilidad | Qué importa / usa |
| :--- | :--- | :--- |
| `backend/training/config.py` | Semillas, rejilla por defecto (`eps` y `min_samples`), hiperparámetros y rutas | `pathlib` |
| `backend/training/data_loading.py` | Carga de `creditcard.csv`, eliminación de nulos/duplicados y validación de columnas | `pandas`, `training.config` |
| `backend/training/splitting.py` | División estratificada sin fuga de datos manteniendo prevalencia real en Val/Test | `numpy`, `pandas` |
| `backend/training/preprocessing.py` | Ajuste exclusivo de `StandardScaler` + `PCA(10)` en Train y transformación de splits | `sklearn.preprocessing`, `sklearn.decomposition` |
| `backend/training/dbscan_safe.py` | Algoritmo DBSCAN exacto por lotes en memoria $O(N \cdot B)$ | `numpy`, `sklearn.metrics` |
| `backend/training/core_samples.py` | Submuestreo uniforme reproducible de core samples (máx. 5,000) | `numpy` |
| `backend/training/evaluation.py` | Evaluación completa (`Precision`, `Recall`, `F1`, `PR-AUC`, `FPR`, falsas alarmas/100k) | `sklearn.metrics`, `app.services.scoring` |
| `backend/training/grid_search.py` | Búsqueda en rejilla evaluada únicamente sobre Validación | `pandas`, `training.dbscan_safe`, `training.core_samples`, `training.evaluation` |
| `backend/training/robustness.py` | Repetición multi-semilla (`42, 7, 123, 2024, 99`) + Bootstrap IC 95% | `numpy`, `training.splitting`, `training.preprocessing`, `training.grid_search` |
| `backend/training/find_eps.py` | Cálculo de curva *k-distance* (muestreada para API y completa para gráfico PNG) | `numpy`, `sklearn.neighbors`, `matplotlib` |
| `backend/training/chart_data.py` | Construcción de `charts_data.json` (PR curve, histograma 40 bins, rejilla, robustez) | `numpy`, `pandas`, `sklearn.metrics`, `app.services.scoring`, `training.find_eps` |
| `backend/training/export_artifacts.py` | Exportación de `.joblib`, `.json` y `.csv` en `backend/artifacts/` | `json`, `joblib`, `training.chart_data`, `training.config` |
| `backend/training/train.py` | Script CLI orquestador del entrenamiento completo o puntual | Módulos de `training/*` |
| `backend/training/validate_dbscan.py` | Verifica equivalencia exacta (`ARI = 1.0`) entre `fit_dbscan_memory_safe` y `sklearn.cluster.DBSCAN` | `sklearn.cluster.DBSCAN`, `sklearn.metrics.adjusted_rand_score`, `training.dbscan_safe` |

### Frontend (`frontend/src/`)

| Archivo | Responsabilidad | Qué importa / usa |
| :--- | :--- | :--- |
| `lib/types.ts` | Interfaces TypeScript compartidas de formularios, predicción, métricas y gráficas | — |
| `lib/constants.ts` | Metadatos `V1..V28`, valores por defecto (`ε=4.0`) y catálogos de pestañas | `lib/types` |
| `lib/format.ts` | Formateadores puros de porcentajes, decimales, enteros y montos USD | — |
| `lib/api.ts` | Cliente HTTP único (`/api/health`, `/api/samples`, `/api/metrics`, `/api/charts`, `/api/predict`) | `lib/types` |
| `hooks/useSamples.ts` | Carga inicial de `/api/samples` y `/api/health` | `react`, `lib/api` |
| `hooks/useMetrics.ts` | Carga y recarga de `/api/metrics` | `react`, `lib/api` |
| `hooks/useCharts.ts` | Carga y recarga de `/api/charts` | `react`, `lib/api` |
| `hooks/usePrediction.ts` | Estado del formulario, muestras rápidas, historial en sesión y manejo de HTTP 503 | `react`, `lib/api`, `lib/constants` |
| `components/ui/*` | `Card`, `Badge`, `Spinner` y `ErrorAlert` reutilizables | `lucide-react` |
| `components/layout/Header.tsx` | Encabezado con estado del motor y alerta automática HTTP 503 | `components/ui/Badge` |
| `components/layout/MainTabs.tsx` | Selector de las 3 pestañas principales (`Analizador`, `Métricas`, `¿Cómo Funciona?`) | `lib/constants`, `lib/types` |
| `components/analyzer/*` | `SampleButtons`, `LatentFeaturesPanel`, `TransactionForm`, `VerdictCard`, `SessionHistoryTable` | `lib/constants`, `lib/format`, `components/ui/*` |
| `components/metrics/MetricsTab.tsx` | Coordinador de las 6 sub-pestañas de visualización con Recharts `2.15.1` | `components/metrics/*`, `components/ui/*` |
| `components/metrics/MetricsSubNav.tsx` | Navegación entre las 6 sub-pestañas de métricas | `lib/constants`, `lib/types` |
| `components/metrics/KpiCards.tsx` | Tarjetas KPI de prueba, parámetros y advertencia de tamaño de muestra (71 fraudes) | `lib/format`, `components/ui/*` |
| `components/metrics/ConfusionMatrixChart.tsx` | Matriz de confusión interactiva por partición (Test / Val / Train) | `lib/format`, `components/ui/Card` |
| `components/metrics/SplitComparisonChart.tsx` | Gráficas Recharts comparativas entre particiones y falsas alarmas / 100k | `recharts`, `components/ui/Card` |
| `components/metrics/PrCurveChart.tsx` | Curva Precision–Recall en prueba con baseline aleatorio | `recharts`, `components/ui/Card` |
| `components/metrics/DistanceHistogram.tsx` | Histograma de 40 bins con umbral `ε` y marcador de la última transacción analizada | `recharts`, `components/ui/*` |
| `components/metrics/GridSearchHeatmap.tsx` | Mapa de calor `eps × min_samples` destacando el ganador en Validación | `components/ui/Card` |
| `components/metrics/EpsSensitivityChart.tsx` | Curva de sensibilidad de `ε` vs `% ruido`, `Recall` y `F1` | `recharts`, `components/ui/Card` |
| `components/metrics/KDistanceChart.tsx` | Curva *k-distance* (`k = 20`) con línea de referencia en `ε = 4.0` | `recharts`, `components/ui/Card` |
| `components/metrics/RobustnessChart.tsx` | Estabilidad en 5 semillas, media ± std e intervalos Bootstrap 95% | `recharts`, `lib/format`, `components/ui/Card` |
| `components/metrics/DatasetSummary.tsx` | Resumen de limpieza, gráfica de particiones y muestra de filas de prueba | `recharts`, `lib/format`, `components/ui/*` |
| `components/how-it-works/HowItWorksTab.tsx` | Explicación teórica del pipeline no supervisado y regla de `ε` | `lib/constants`, `components/ui/Card` |
| `app/page.tsx` | Composición limpia (< 80 líneas) conectando hooks y pestañas | `hooks/*`, `components/*` |
