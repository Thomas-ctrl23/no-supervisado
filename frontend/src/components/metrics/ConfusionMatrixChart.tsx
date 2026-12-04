// Responsabilidad: Matriz de confusión visual tipo mapa de calor con selector de partición.
"use client";

import React, { useState } from "react";
import { formatInteger } from "../../lib/format";
import { ChartsData, CompactConfusionMatrix } from "../../lib/types";
import { Card } from "../ui/Card";

type SplitKey = "test" | "validation" | "train";

const SPLIT_LABELS: Record<SplitKey, string> = {
  test: "Prueba (Test)",
  validation: "Validación",
  train: "Entrenamiento",
};

interface ConfusionMatrixChartProps {
  matrices: ChartsData["confusion_matrices"];
}

export function ConfusionMatrixChart({ matrices }: ConfusionMatrixChartProps) {
  const [split, setSplit] = useState<SplitKey>("test");
  const cm: CompactConfusionMatrix = matrices[split];
  const total = cm.tn + cm.fp + cm.fn + cm.tp;
  const pct = (n: number) =>
    total > 0 ? `${((n / total) * 100).toFixed(2)}%` : "0.00%";

  return (
    <Card
      title="Matriz de Confusión por Partición"
      subtitle={`Distribución de aciertos y errores en ${SPLIT_LABELS[split]} (${formatInteger(total)} registros)`}
      rightSlot={
        <div className="flex gap-1 bg-slate-100 p-1 rounded-lg border border-slate-200">
          {(["test", "validation", "train"] as SplitKey[]).map((key) => (
            <button
              key={key}
              type="button"
              onClick={() => setSplit(key)}
              className={`px-2.5 py-1 rounded-md text-[11px] font-medium transition ${
                split === key
                  ? "bg-white text-blue-700 shadow-sm"
                  : "text-slate-600 hover:text-slate-900"
              }`}
            >
              {SPLIT_LABELS[key]}
            </button>
          ))}
        </div>
      }
    >
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
        <div className="p-4 rounded-xl border border-emerald-200 bg-emerald-50/80">
          <div className="flex justify-between items-center text-emerald-800">
            <span className="font-semibold">Verdaderos Negativos (TN)</span>
            <span className="font-mono text-[11px]">{pct(cm.tn)}</span>
          </div>
          <span className="text-2xl font-bold font-mono text-emerald-700 mt-1 block">
            {formatInteger(cm.tn)}
          </span>
          <span className="text-[11px] text-emerald-700/80">
            Legítimas aprobadas correctamente
          </span>
        </div>

        <div className="p-4 rounded-xl border border-amber-200 bg-amber-50/80">
          <div className="flex justify-between items-center text-amber-900">
            <span className="font-semibold">Falsos Positivos (FP)</span>
            <span className="font-mono text-[11px]">{pct(cm.fp)}</span>
          </div>
          <span className="text-2xl font-bold font-mono text-amber-700 mt-1 block">
            {formatInteger(cm.fp)}
          </span>
          <span className="text-[11px] text-amber-800/80">
            Falsas alarmas en legítimas
          </span>
        </div>

        <div className="p-4 rounded-xl border border-rose-200 bg-rose-50/80">
          <div className="flex justify-between items-center text-rose-900">
            <span className="font-semibold">Falsos Negativos (FN)</span>
            <span className="font-mono text-[11px]">{pct(cm.fn)}</span>
          </div>
          <span className="text-2xl font-bold font-mono text-rose-700 mt-1 block">
            {formatInteger(cm.fn)}
          </span>
          <span className="text-[11px] text-rose-700/80">
            Fraudes no detectados
          </span>
        </div>

        <div className="p-4 rounded-xl border border-blue-200 bg-blue-50/80">
          <div className="flex justify-between items-center text-blue-900">
            <span className="font-semibold">Verdaderos Positivos (TP)</span>
            <span className="font-mono text-[11px]">{pct(cm.tp)}</span>
          </div>
          <span className="text-2xl font-bold font-mono text-blue-700 mt-1 block">
            {formatInteger(cm.tp)}
          </span>
          <span className="text-[11px] text-blue-700/80">
            Fraudes interceptados
          </span>
        </div>
      </div>
    </Card>
  );
}
