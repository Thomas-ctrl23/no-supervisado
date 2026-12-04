// Responsabilidad: Hook para cargar las transacciones de muestra del conjunto de prueba (/api/samples) y salud (/api/health).
"use client";

import { useCallback, useEffect, useState } from "react";
import { fetchHealth, fetchSamples } from "../lib/api";
import { HealthResponse, SampleTransaction } from "../lib/types";

export function useSamples() {
  const [samples, setSamples] = useState<SampleTransaction[]>([]);
  const [health, setHealth] = useState<HealthResponse | null>(null);
  const [loading, setLoading] = useState(true);

  const reload = useCallback(async () => {
    setLoading(true);
    try {
      const [samplesData, healthData] = await Promise.all([
        fetchSamples().catch(() => [] as SampleTransaction[]),
        fetchHealth().catch(() => null),
      ]);
      setSamples(samplesData);
      setHealth(healthData);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    reload();
  }, [reload]);

  return { samples, health, loading, reload };
}
