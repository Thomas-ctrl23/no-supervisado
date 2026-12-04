// Responsabilidad: Hook para obtener los datos precalculados de gráficas (/api/charts).
"use client";

import { useCallback, useEffect, useState } from "react";
import { fetchCharts } from "../lib/api";
import { ChartsData } from "../lib/types";

export function useCharts() {
  const [charts, setCharts] = useState<ChartsData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const reload = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await fetchCharts();
      setCharts(data);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "No se pudieron cargar los datos de gráficas."
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    reload();
  }, [reload]);

  return { charts, loading, error, reload };
}
