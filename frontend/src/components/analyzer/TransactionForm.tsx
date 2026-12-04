// Responsabilidad: Formulario de entrada para evaluar una transacción individual contra DBSCAN.
"use client";

import React from "react";
import { TransactionForm as TransactionFormValues } from "../../lib/types";
import { Card } from "../ui/Card";
import { LatentFeaturesPanel } from "./LatentFeaturesPanel";
import { SampleButtons } from "./SampleButtons";

interface TransactionFormProps {
  formData: TransactionFormValues;
  loading: boolean;
  onChange: (field: string, value: string) => void;
  onLoadLegit: () => void;
  onLoadFraud: () => void;
  onLoadRandom: () => void;
  onResetV: () => void;
  onSubmit: () => void;
}

export function TransactionForm({
  formData,
  loading,
  onChange,
  onLoadLegit,
  onLoadFraud,
  onLoadRandom,
  onResetV,
  onSubmit,
}: TransactionFormProps) {
  const handleFormSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSubmit();
  };

  return (
    <Card
      title="Parámetros de la Transacción"
      subtitle="Ingresa o carga una transacción del conjunto de prueba para clasificarla."
      rightSlot={
        <SampleButtons
          onLoadLegit={onLoadLegit}
          onLoadFraud={onLoadFraud}
          onLoadRandom={onLoadRandom}
        />
      }
    >
      <form onSubmit={handleFormSubmit} className="space-y-5">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="space-y-1.5">
            <label
              htmlFor="input-Amount"
              className="text-xs font-semibold text-slate-700 block"
            >
              Monto de Operación (Amount USD)
            </label>
            <input
              id="input-Amount"
              type="number"
              step="0.01"
              min="0"
              value={formData.Amount}
              onChange={(e) => onChange("Amount", e.target.value)}
              className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2.5 text-sm font-mono text-slate-900 focus:bg-white focus:outline-none focus:border-blue-500"
            />
          </div>

          <div className="space-y-1.5">
            <label
              htmlFor="input-Time"
              className="text-xs font-semibold text-slate-700 block"
            >
              Tiempo Relativo (Time en segundos)
            </label>
            <input
              id="input-Time"
              type="number"
              step="1"
              min="0"
              value={formData.Time}
              onChange={(e) => onChange("Time", e.target.value)}
              className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2.5 text-sm font-mono text-slate-900 focus:bg-white focus:outline-none focus:border-blue-500"
            />
          </div>
        </div>

        <LatentFeaturesPanel
          formData={formData}
          onChange={onChange}
          onReset={onResetV}
        />

        <div className="flex justify-end">
          <button
            type="submit"
            disabled={loading}
            className="w-full sm:w-auto px-6 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 disabled:bg-blue-400 text-white text-sm font-semibold shadow-sm transition"
          >
            {loading ? "Analizando densidad..." : "Analizar Transacción"}
          </button>
        </div>
      </form>
    </Card>
  );
}
