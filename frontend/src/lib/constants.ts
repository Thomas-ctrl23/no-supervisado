// Responsabilidad: Centraliza constantes del modelo, metadatos V1..V28 y configuración de pestañas.

import { FeatureMeta, MainTabId, MetricsSubTabId, TransactionForm } from "./types";

export const FEATURE_ORDER: string[] = [
  "Time",
  ...Array.from({ length: 28 }, (_, i) => `V${i + 1}`),
  "Amount",
];

export const V_KEYS: string[] = Array.from({ length: 28 }, (_, i) => `V${i + 1}`);

export const DEFAULT_EPS = 4.0;
export const DEFAULT_MIN_SAMPLES = 20;

export function createInitialTransactionForm(): TransactionForm {
  const initial: TransactionForm = { Time: 0, Amount: 45.0 };
  for (let i = 1; i <= 28; i++) {
    initial[`V${i}`] = 0.0;
  }
  return initial;
}

export const MAIN_TABS: Array<{ id: MainTabId; label: string }> = [
  { id: "analyzer", label: "Analizador de Transacción" },
  { id: "metrics", label: "Métricas del Modelo" },
  { id: "about", label: "¿Cómo Funciona?" },
];

export const METRICS_SUB_TABS: Array<{ id: MetricsSubTabId; label: string }> = [
  { id: "summary", label: "1. Resumen" },
  { id: "performance", label: "2. Rendimiento" },
  { id: "distances", label: "3. Distribución de distancias" },
  { id: "hyperparameters", label: "4. Hiperparámetros" },
  { id: "robustness", label: "5. Robustez" },
  { id: "dataset", label: "6. Datos" },
];

// Diccionario interpretativo de las 28 componentes PCA basado en estudios de correlación de fraude
export const FEATURE_METADATA: Record<string, FeatureMeta> = {
  V14: { code: "V14", label: "Alerta Crítica de Dispositivo", category: "Crítico", hint: "Máxima correlación inversa con el fraude bancario" },
  V12: { code: "V12", label: "Patrón de Autenticación", category: "Crítico", hint: "Desviación en verificación y validación de seguridad" },
  V10: { code: "V10", label: "Desviación de Perfil", category: "Crítico", hint: "Comportamiento atípico respecto al consumo del usuario" },
  V17: { code: "V17", label: "Anomalía de Red / IP", category: "Crítico", hint: "Discrepancia en canal, origen o geolocalización IP" },
  V4:  { code: "V4",  label: "Velocidad de Transacción", category: "Alto Riesgo", hint: "Frecuencia inusual de intentos en ventanas cortas" },
  V11: { code: "V11", label: "Patrón de Reintentos", category: "Alto Riesgo", hint: "Intentos sucesivos con montos variables" },
  V2:  { code: "V2",  label: "Canal de Pago / POS", category: "Alto Riesgo", hint: "Variación de pasarela o terminal física" },
  V3:  { code: "V3",  label: "Consistencia de Sesión", category: "Normal", hint: "Huella y tokens de la sesión activa" },
  V7:  { code: "V7",  label: "Reputación del Comercio", category: "Normal", hint: "Nivel de riesgo del establecimiento (MCC)" },
  V9:  { code: "V9",  label: "Historial de Saldo", category: "Normal", hint: "Movimientos bancarios previos inmediatos" },
  V1:  { code: "V1",  label: "Segmento del Tarjetahabiente", category: "Normal", hint: "Perfil demográfico y antigüedad general" },
  V5:  { code: "V5",  label: "Geolocalización Latente", category: "Normal", hint: "Distancia estimada a transacciones habituales" },
  V6:  { code: "V6",  label: "Dispersión de Horario", category: "Normal", hint: "Operación fuera de la ventana habitual" },
  V8:  { code: "V8",  label: "Validación de Chip / PIN", category: "Normal", hint: "Integridad del medio de pago electrónico" },
  V13: { code: "V13", label: "Verificación de Emisor", category: "Normal", hint: "Respuesta del banco emisor de la tarjeta" },
  V15: { code: "V15", label: "Firma Digital de App", category: "Normal", hint: "Validación de versión y entorno cliente" },
  V16: { code: "V16", label: "Variación de Límite", category: "Normal", hint: "Impacto en el límite de crédito disponible" },
  V18: { code: "V18", label: "Riesgo Cruzado", category: "Normal", hint: "Alertas en otras cuentas vinculadas" },
  V19: { code: "V19", label: "Divergencia de Divisa", category: "Normal", hint: "Transacciones multimoneda infrecuentes" },
  V20: { code: "V20", label: "Consumo Acumulado", category: "Normal", hint: "Gasto diario o semanal acumulado" },
  V21: { code: "V21", label: "Latencia de Autorización", category: "Normal", hint: "Tiempos de ida y vuelta en la pasarela" },
  V22: { code: "V22", label: "Dispositivos Concurrentes", category: "Normal", hint: "Acceso simultáneo desde múltiples puntos" },
  V23: { code: "V23", label: "Patrón Biométrico", category: "Normal", hint: "Telemetría de interacción con teclado/pantalla" },
  V24: { code: "V24", label: "Detección de Proxy / VPN", category: "Normal", hint: "Ocultamiento deliberado del origen real" },
  V25: { code: "V25", label: "Madurez de Cuenta", category: "Normal", hint: "Comportamiento del tarjetahabiente a largo plazo" },
  V26: { code: "V26", label: "Huella de Hardware", category: "Normal", hint: "Fingerprinting de navegador o terminal" },
  V27: { code: "V27", label: "Discrepancia de Facturación", category: "Normal", hint: "Diferencia entre dirección de cobro y entrega" },
  V28: { code: "V28", label: "Índice de Contracargos", category: "Normal", hint: "Historial de disputas financieras" },
};
