// Responsabilidad: Cliente HTTP único hacia el backend FastAPI (sin endpoints por lote).

import {
  ChartsData,
  HealthResponse,
  MetricsData,
  PredictionResult,
  SampleTransaction,
  TransactionForm,
} from "./types";

export const API_URL = (
  process.env.NEXT_PUBLIC_API_URL || "http://127.0.0.1:8000"
).replace(/\/$/, "");

export class ApiHttpError extends Error {
  status: number;
  constructor(status: number, message: string) {
    super(message);
    this.status = status;
  }
}

async function fetchJson<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(`${API_URL}${path}`, init);
  if (!res.ok) {
    let detail = `Error HTTP ${res.status}`;
    try {
      const errData = await res.json();
      if (errData?.detail) detail = String(errData.detail);
    } catch {
      // Mantiene el mensaje genérico si el cuerpo no es JSON
    }
    throw new ApiHttpError(res.status, detail);
  }
  return (await res.json()) as T;
}

export function fetchHealth(): Promise<HealthResponse> {
  return fetchJson<HealthResponse>("/api/health");
}

export function fetchSamples(): Promise<SampleTransaction[]> {
  return fetchJson<SampleTransaction[]>("/api/samples");
}

export function fetchMetrics(): Promise<MetricsData> {
  return fetchJson<MetricsData>("/api/metrics");
}

export function fetchCharts(): Promise<ChartsData> {
  return fetchJson<ChartsData>("/api/charts");
}

export function predictTransaction(
  payload: TransactionForm
): Promise<PredictionResult> {
  return fetchJson<PredictionResult>("/api/predict", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
}
