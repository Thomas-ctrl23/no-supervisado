// Responsabilidad: Panel colapsable de variables latentes V1..V28 con filtros por riesgo y reset.
"use client";

import React, { useMemo, useState } from "react";
import { ChevronDown, ChevronUp, Info, RotateCcw } from "lucide-react";
import { FEATURE_METADATA, V_KEYS } from "../../lib/constants";
import { TransactionForm } from "../../lib/types";

type RiskFilter = "ALL" | "CRITICAL" | "HIGH";

interface LatentFeaturesPanelProps {
  formData: TransactionForm;
  onChange: (field: string, value: string) => void;
  onReset: () => void;
}

export function LatentFeaturesPanel({
  formData,
  onChange,
  onReset,
}: LatentFeaturesPanelProps) {
  const [expanded, setExpanded] = useState(false);
  const [filter, setFilter] = useState<RiskFilter>("ALL");

  const visibleKeys = useMemo(() => {
    if (filter === "ALL") return V_KEYS;
    if (filter === "CRITICAL") {
      return V_KEYS.filter((k) => FEATURE_METADATA[k]?.category === "Crítico");
    }
    return V_KEYS.filter(
      (k) =>
        FEATURE_METADATA[k]?.category === "Crítico" ||
        FEATURE_METADATA[k]?.category === "Alto Riesgo"
    );
  }, [filter]);

  return (
    <div className="border border-slate-200 rounded-xl overflow-hidden">
      <button
        type="button"
        onClick={() => setExpanded((prev) => !prev)}
        className="w-full px-4 py-3 bg-slate-50 hover:bg-slate-100/80 flex items-center justify-between text-xs font-semibold text-slate-700 transition"
      >
        <span>Variables Latentes PCA (V1 – V28)</span>
        <span className="inline-flex items-center gap-1 text-blue-600">
          {expanded ? "Ocultar" : "Mostrar / Editar"}
          {expanded ? (
            <ChevronUp className="w-4 h-4" />
          ) : (
            <ChevronDown className="w-4 h-4" />
          )}
        </span>
      </button>

      {expanded && (
        <div className="p-4 space-y-4 bg-white">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap gap-1.5">
              {[
                { id: "ALL" as RiskFilter, label: "Todas (28)" },
                { id: "CRITICAL" as RiskFilter, label: "Críticas (4)" },
                { id: "HIGH" as RiskFilter, label: "Alto Impacto (7)" },
              ].map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setFilter(item.id)}
                  className={`px-2.5 py-1 rounded-md text-[11px] font-medium transition ${
                    filter === item.id
                      ? "bg-blue-600 text-white"
                      : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                  }`}
                >
                  {item.label}
                </button>
              ))}
            </div>

            <button
              type="button"
              onClick={onReset}
              className="px-2.5 py-1 rounded-md text-[11px] font-medium text-slate-600 hover:bg-slate-100 border border-slate-200 inline-flex items-center gap-1"
            >
              <RotateCcw className="w-3 h-3" />
              Reset 0.0
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            {visibleKeys.map((key) => {
              const meta = FEATURE_METADATA[key];
              const badgeColor =
                meta?.category === "Crítico"
                  ? "bg-rose-50 text-rose-700 border-rose-200"
                  : meta?.category === "Alto Riesgo"
                  ? "bg-amber-50 text-amber-700 border-amber-200"
                  : "bg-slate-50 text-slate-500 border-slate-200";
              return (
                <div
                  key={key}
                  className="p-2.5 rounded-lg border border-slate-200 bg-slate-50/50 space-y-1"
                >
                  <div className="flex items-center justify-between gap-1">
                    <label
                      htmlFor={`input-${key}`}
                      className="text-[11px] font-semibold text-slate-800"
                      title={meta?.hint}
                    >
                      {key} · {meta?.label}
                    </label>
                    <span
                      className={`text-[9px] px-1.5 py-0.5 rounded border ${badgeColor}`}
                      title={meta?.hint}
                    >
                      {meta?.category}
                    </span>
                  </div>
                  <input
                    id={`input-${key}`}
                    type="number"
                    step="0.001"
                    value={formData[key] ?? 0}
                    onChange={(e) => onChange(key, e.target.value)}
                    className="w-full bg-white border border-slate-200 rounded px-2 py-1 text-xs font-mono text-slate-900 focus:outline-none focus:border-blue-500"
                  />
                </div>
              );
            })}
          </div>

          <p className="text-[11px] text-slate-400 flex items-center gap-1.5">
            <Info className="w-3.5 h-3.5 shrink-0" />
            Los componentes V1..V28 ya provienen anonimizados por PCA en el dataset original ULB.
          </p>
        </div>
      )}
    </div>
  );
}
