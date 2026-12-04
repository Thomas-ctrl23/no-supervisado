// Responsabilidad: Hook de estado y acciones para analizar una transacción individual y su historial.
"use client";

import { useCallback, useState } from "react";
import { ApiHttpError, predictTransaction } from "../lib/api";
import { createInitialTransactionForm } from "../lib/constants";
import {
  HistoryItem,
  PredictionResult,
  SampleTransaction,
  TransactionForm,
} from "../lib/types";

export function usePrediction(samples: SampleTransaction[]) {
  const [formData, setFormData] = useState<TransactionForm>(
    createInitialTransactionForm
  );
  const [result, setResult] = useState<PredictionResult | null>(null);
  const [history, setHistory] = useState<HistoryItem[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [modelUnavailableAlert, setModelUnavailableAlert] = useState<
    string | null
  >(null);

  const handleInputChange = useCallback((field: string, value: string) => {
    const num = parseFloat(value);
    setFormData((prev) => ({
      ...prev,
      [field]: Number.isNaN(num) ? 0 : num,
    }));
  }, []);

  const applyTransaction = useCallback((tx: SampleTransaction) => {
    const next = createInitialTransactionForm();
    next.Time = Number(tx.Time ?? 0);
    next.Amount = Number(tx.Amount ?? 0);
    for (let i = 1; i <= 28; i++) {
      const key = `V${i}`;
      next[key] = Number(tx[key] ?? 0);
    }
    setFormData(next);
    setResult(null);
    setError(null);
  }, []);

  const loadSample = useCallback(
    (type: "legit" | "fraud") => {
      const target = type === "fraud" ? 1 : 0;
      const matches = samples.filter((s) => s._is_fraud_ground_truth === target);
      if (matches.length > 0) {
        const chosen = matches[Math.floor(Math.random() * matches.length)];
        applyTransaction(chosen);
        return;
      }
      const fallback = createInitialTransactionForm();
      if (type === "fraud") {
        fallback.Time = 406;
        fallback.Amount = 2125.87;
        fallback.V1 = -3.04;
        fallback.V2 = 3.12;
        fallback.V3 = -5.81;
        fallback.V4 = 4.91;
        fallback.V10 = -6.12;
        fallback.V12 = -8.45;
        fallback.V14 = -11.32;
        fallback.V17 = -9.12;
      } else {
        fallback.Time = 45200;
        fallback.Amount = 42.5;
        fallback.V1 = 1.24;
        fallback.V2 = -0.32;
        fallback.V4 = -0.15;
        fallback.V14 = 0.28;
      }
      setFormData(fallback);
      setResult(null);
      setError(null);
    },
    [samples, applyTransaction]
  );

  const loadRandom = useCallback(() => {
    if (samples.length > 0) {
      const chosen = samples[Math.floor(Math.random() * samples.length)];
      applyTransaction(chosen);
      return;
    }
    const rnd = createInitialTransactionForm();
    rnd.Time = Math.floor(Math.random() * 172000);
    rnd.Amount = parseFloat((Math.random() * 1500 + 5).toFixed(2));
    for (let i = 1; i <= 28; i++) {
      rnd[`V${i}`] = parseFloat((Math.random() * 4 - 2).toFixed(3));
    }
    setFormData(rnd);
    setResult(null);
    setError(null);
  }, [samples, applyTransaction]);

  const resetVFeatures = useCallback(() => {
    setFormData((prev) => {
      const next = { ...prev };
      for (let i = 1; i <= 28; i++) {
        next[`V${i}`] = 0;
      }
      return next;
    });
  }, []);

  const handlePredict = useCallback(async () => {
    setLoading(true);
    setError(null);
    setResult(null);
    try {
      const data = await predictTransaction(formData);
      setResult(data);
      setModelUnavailableAlert(null);
      setHistory((prev) => [
        {
          id: Date.now(),
          amount: formData.Amount,
          time: formData.Time,
          ...data,
        },
        ...prev.slice(0, 9),
      ]);
    } catch (err) {
      if (err instanceof ApiHttpError && err.status === 503) {
        setModelUnavailableAlert(err.message);
        setError(`Modelo no disponible (503): ${err.message}`);
      } else {
        setError(
          err instanceof Error ? err.message : "Error de conexión con la API"
        );
      }
    } finally {
      setLoading(false);
    }
  }, [formData]);

  return {
    formData,
    result,
    history,
    loading,
    error,
    modelUnavailableAlert,
    setModelUnavailableAlert,
    handleInputChange,
    loadSample,
    loadRandom,
    resetVFeatures,
    handlePredict,
  };
}
