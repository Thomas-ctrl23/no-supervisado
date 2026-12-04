# Sistema de Detección de Fraude con Aprendizaje No Supervisado (DBSCAN)

Proyecto universitario de Seguridad Informática y Machine Learning para clasificación de transacciones financieras en tiempo real empleando **DBSCAN** y **PCA**, optimizado para despliegue Serverless en **Vercel**.

---

## 1. Descarga del Dataset con Kaggle CLI

El dataset oficial es **Credit Card Fraud Detection** (ULB Machine Learning Group):
- **284,807 transacciones originales** (492 fraudes originales).
- **Tras eliminar 1,081 duplicados:** **283,726 transacciones limpias** con **473 fraudes únicos** (~0.1667% de prevalencia real).

Descárgalo en la raíz del backend con:

```bash
# Configura tus credenciales (~/.kaggle/kaggle.json)
kaggle datasets download -d mlg-ulb/creditcardfraud --unzip -p backend/
```

Verifica que el archivo `creditcard.csv` quede en `backend/creditcard.csv`.

---

## 2. Ajuste de Hiperparámetros y Entrenamiento Local

> **Aviso de Arquitectura Serverless**: No se entrena en Vercel debido al límite de tiempo de ejecución y al sistema de archivos de solo lectura. El entrenamiento se ejecuta localmente y los artefactos ligeros (`.joblib`, `.json` y `grid_search.csv`) se commitean en `backend/artifacts/`. Para ver el detalle modular de cada archivo consulta [docs/ARQUITECTURA.md](docs/ARQUITECTURA.md).

### Paso 2.1: Crear entorno virtual e instalar dependencias de entrenamiento
```bash
cd backend
python -m venv .venv

# En Windows:
.venv\Scripts\activate
# En Linux/macOS:
# source .venv/bin/activate

pip install -r requirements-train.txt
```

Para inspeccionar las versiones exactas instaladas en tu entorno local (y verificar que coincidan con `requirements.txt` y `requirements-train.txt`):
```bash
pip freeze
```

### Paso 2.2: Ejecutar entrenamiento y búsqueda en rejilla (por defecto)
```bash
python training/train.py
```

Este script ejecuta de forma reproducible (`--random-state 42`):
1. **Limpieza:** Detecta y elimina nulos (0) y duplicados (1,081), registrando los conteos reales.
2. **División sin fuga de datos (antes de escalar/PCA):**
   - **Fraudes (473 únicos):** 70% entrenamiento (331), 15% validación (71), 15% prueba (71).
   - **Legítimas:** 20,000 para entrenamiento; del resto se muestrean sin solapamiento **42,518** para validación y **42,518** para prueba, manteniendo exactamente la **prevalencia real de fraude (0.1667%)** en validación y prueba.
3. **Preprocesamiento:** Ajusta `StandardScaler` y `PCA(10)` **únicamente** con el conjunto de entrenamiento; validación y prueba solo se transforman.
4. **Búsqueda en rejilla por defecto:** Evalúa `eps` en `[1.5, 2.0, 2.5, 3.0, 3.5, 4.0, 4.5, 5.0, 6.0]` y `min_samples` en `[5, 10, 20]` (evaluando con los core samples exportados, máximo 5,000 puntos). Elige la mejor combinación usando **solo Validación** (criterio: mayor `F1`; desempate por `PR-AUC` con `average_precision_score`) y guarda toda la tabla en `backend/artifacts/grid_search.csv` y `grid_search.json`.
5. **Evaluación final y robustez:** Evalúa una sola vez sobre el conjunto de **Prueba** con los core samples exportados, calcula `false_positive_rate`, `estimated_false_alarms_per_100k_transactions` y la línea base aleatoria de `PR-AUC`. Además, repite todo el pipeline con **5 semillas** (`42, 7, 123, 2024, 99`) y calcula intervalos de confianza del **95% por bootstrap (1,000 remuestreos)** guardando `backend/artifacts/robustness.json` y el bloque `robustness` en `backend/artifacts/metrics.json`. Los `.joblib` exportados corresponden exclusivamente a la semilla principal (`42`).
6. **Muestras reales de prueba:** Extrae 5 legítimas y 5 fraudes del conjunto de **Prueba** en `backend/artifacts/sample_transactions.json`.
7. **Versiones y Gráficas:** Registra las versiones exactas de `python`, `numpy`, `scikit-learn` y `joblib` en `backend/artifacts/params.json`, y precalcula `backend/artifacts/charts_data.json` para alimentar las visualizaciones interactivas del frontend sin re-ejecutar DBSCAN en producción.

Si deseas entrenar una combinación puntual sin correr toda la rejilla (o omitir las 4 semillas extra con `--skip-robustness`):
```bash
python training/train.py --eps 4.0 --min-samples 20 --skip-robustness
```

### Paso 2.3: Validar implementación segura de DBSCAN y generar gráfico del codo
Para validar que `fit_dbscan_memory_safe()` coincide exactamente con `sklearn.cluster.DBSCAN` (`ARI = 1.0`):
```bash
python training/validate_dbscan.py
```

Para generar el gráfico del codo (*k-distance plot*) para el informe:
```bash
python training/find_eps.py
```
Este script lee el `eps` y `min_samples` seleccionados en `backend/artifacts/params.json` y guarda el gráfico en `docs/k_distance_plot.png` (permitido en `.gitignore` mediante `!docs/*.png`).

---

## 3. Pruebas Locales del Backend con Uvicorn

```bash
cd backend
uvicorn api.index:app --reload --port 8000
```
Comprueba los endpoints:
- Salud: [http://127.0.0.1:8000/api/health](http://127.0.0.1:8000/api/health)
- Métricas: [http://127.0.0.1:8000/api/metrics](http://127.0.0.1:8000/api/metrics)
- Datos para gráficas: [http://127.0.0.1:8000/api/charts](http://127.0.0.1:8000/api/charts)
- Muestras de prueba: [http://127.0.0.1:8000/api/samples](http://127.0.0.1:8000/api/samples)
- Predicción individual: `POST http://127.0.0.1:8000/api/predict` (la evaluación por lotes fue retirada para mantener el analizador enfocado en transacciones individuales)
- Documentación Swagger interactiva: [http://127.0.0.1:8000/docs](http://127.0.0.1:8000/docs)

---

## 4. Pruebas Locales del Frontend

Abre otra terminal:
```bash
cd frontend
npm install
npm run dev
```
Abre en tu navegador [http://localhost:3000](http://localhost:3000). La interfaz cuenta con 3 pestañas principales (**Analizador de Transacción**, **Métricas del Modelo** con 6 sub-pestañas de gráficas interactivas en Recharts, y **¿Cómo Funciona?**).

---

## 5. Despliegue en Vercel (Paso a Paso)

Dado que es un repositorio con frontend y backend desacoplados, se configuran como **dos proyectos independientes en Vercel** vinculados al mismo repositorio de GitHub.

> **Versión de Python en Vercel**: El archivo `backend/.python-version` fija `3.13` para coincidir con el entrenamiento local (Python 3.13.x) y evitar incompatibilidades al cargar los `.joblib`. Si no se define este archivo, Vercel usa Python 3.12 por defecto.

### Proyecto 1: Desplegar el Backend primero
1. En [Vercel Dashboard](https://vercel.com/new), selecciona **Add New > Project** e importa tu repositorio.
2. Configura el proyecto:
   - **Project Name**: `fraud-dbscan-backend`
   - **Framework Preset**: `Other`
   - **Root Directory**: Haz clic en *Edit* y selecciona `backend`.
3. Variables de Entorno iniciales:
   - `ALLOWED_ORIGINS`: `*` (temporalmente para el primer despliegue).
4. Haz clic en **Deploy**.
5. Copia la URL asignada (ejemplo: `https://fraud-dbscan-backend.vercel.app`).

### Proyecto 2: Desplegar el Frontend
1. En Vercel Dashboard, selecciona **Add New > Project** e importa el mismo repositorio.
2. Configura el proyecto:
   - **Project Name**: `fraud-dbscan-frontend`
   - **Framework Preset**: `Next.js`
   - **Root Directory**: Haz clic en *Edit* y selecciona `frontend`.
3. Variables de Entorno:
   - `NEXT_PUBLIC_API_URL`: Pega la URL del backend desplegado en el paso anterior (sin barra final, ej: `https://fraud-dbscan-backend.vercel.app`).
4. Haz clic en **Deploy** y copia la URL final del frontend (ejemplo: `https://fraud-dbscan-frontend.vercel.app`).

### Paso Final de Seguridad (CORS)
Después del primer despliegue exitoso del frontend:
1. Vuelve al proyecto del **Backend** en Vercel (**Settings > Environment Variables**).
2. Cambia `ALLOWED_ORIGINS` de `*` a la **URL exacta de tu frontend** (ej: `https://fraud-dbscan-frontend.vercel.app`).
3. Haz **Redeploy** del backend para aplicar la restricción de CORS.

---

## 6. Limitaciones Teóricas y Prácticas para el Informe Universitario

1. **DBSCAN es transductivo (no tiene `.predict()` nativo)**:
   - La asignación de nuevas transacciones por distancia euclidiana ($\le \varepsilon$ respecto a un *core sample* equivale a ser *density-reachable*) es matemáticamente fiel al algoritmo, pero el modelo resultante es **estático**: los puntos nuevos no actualizan los clusters existentes, no se adapta automáticamente a cambios de comportamiento (*concept drift*) sin reentrenamiento periódico, y el submuestreo de *core samples* (máx. 5,000) puede introducir falsos positivos en las fronteras de densidad.
2. **Supuesto de densidad global uniforme**:
   - DBSCAN utiliza un único radio $\varepsilon$ para todo el espacio de características, asumiendo que todos los grupos legítimos comparten la misma densidad. Algoritmos como **OPTICS** o **HDBSCAN** manejan densidades variables, mientras que **Isolation Forest** ofrece un enfoque alternativo basado en aislamiento en lugar de densidad.
3. **Costo computacional y memoria**:
   - En el peor caso DBSCAN tiene complejidad $O(N^2)$, a la cual se aproxima en alta dimensión; mediante índices espaciales (KD-tree / Ball-tree) puede reducirse a $\sim O(N \log N)$ solo en pocas dimensiones. Calcular una matriz completa de distancias para las 284,807 transacciones requeriría cientos de GB de RAM, por lo que fue imprescindible aplicar reducción con PCA (10 componentes) y submuestreo en entrenamiento.
4. **Límites de tamaño en funciones serverless de Vercel**:
   - Según la documentación vigente de Vercel, el límite estándar para despliegues Python es de **500 MB** descomprimidos (históricamente 250 MB; ampliable hasta **5 GB** con *Large Functions* beta en Fluid compute). `scikit-learn` depende obligatoriamente de `scipy` (que no puede evitarse en producción), pero sí se excluyen `pandas`, `matplotlib` y `kaggle` de `requirements.txt` para mantener la función ligera y con arranque rápido.
5. **Distorsión de densidad por muestreo en entrenamiento**:
   - Entrenar con una muestra de 20,000 transacciones legítimas (en lugar de las 283,253 limpias disponibles) reduce la densidad absoluta del espacio de entrenamiento y altera el significado efectivo de $\varepsilon$ y `min_samples` respecto al flujo real de producción.
6. **Desbalance extremo (~0.17% de fraude) y falsas alarmas**:
   - Tras eliminar los 1,081 registros duplicados quedan **473 fraudes** (no 492) entre 283,726 transacciones limpias (0.1667%). Con tan pocos casos positivos en validación y prueba (71 en cada split), métricas como Precision y F1 presentan alta varianza; por ello es fundamental reportar la tasa de falsos positivos y las **falsas alarmas estimadas por cada 100,000 transacciones reales**.
7. **Opacidad interpretativa por anonimización PCA**:
   - Las variables `V1` a `V28` ya fueron transformadas con PCA por el proveedor original del dataset por confidencialidad bancaria, lo que impide explicar en lenguaje de negocio (comercio, país, tipo de tarjeta) por qué una transacción fue marcada como fraude.
8. **Supuesto "fraude = anomalía"**:
   - El modelado no supervisado por densidad asume que todo fraude se manifiesta como un punto aislado (ruido). Un atacante que imite montos y patrones frecuentes dentro de un cluster denso de compras legítimas no será detectado (falso negativo).
9. **Sesgo temporal y geográfico del dataset (2013)**:
   - Los datos corresponden únicamente a operaciones con tarjetas europeas durante dos días de septiembre de 2013; los hábitos de pago digitales actuales pueden no estar reflejados y limitar la generalización.
