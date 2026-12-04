// Responsabilidad: Hook para cargar las métricas de evaluación y estado del modelo desde la API.
"use client";

import { useCallback, useEffect, useState } from "react";
import { fetchMetrics } from "../lib/api";
import { MetricsData } from "../lib/types";

export function useMetrics() {
  const [metrics, setMetrics] = useState<MetricsData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const reload = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await fetchMetrics();
      setMetrics(data);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "No se pudieron cargar las métricas."
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    reload();
  }, [reload]);

  return { metrics, loading, error, reload };
}
