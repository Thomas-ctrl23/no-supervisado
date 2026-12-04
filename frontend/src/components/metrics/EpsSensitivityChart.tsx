// Responsabilidad: Curvas de sensibilidad de ε frente a % de ruido en train, Recall y F1 en validación.
"use client";

import React, { useMemo, useState } from "react";
import {
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { GridSearchRow } from "../../lib/types";
import { Card } from "../ui/Card";

interface EpsSensitivityChartProps {
  rows: GridSearchRow[];
  selectedEps: number;
  selectedMinSamples: number;
}

export function EpsSensitivityChart({
  rows,
  selectedEps,
  selectedMinSamples,
}: EpsSensitivityChartProps) {
  const msOptions = useMemo(
    () =>
      Array.from(new Set(rows.map((r) => r.min_samples))).sort((a, b) => a - b),
    [rows]
  );
  const [activeMs, setActiveMs] = useState<number>(selectedMinSamples);

  const series = useMemo(
    () =>
      rows
        .filter((r) => r.min_samples === activeMs)
        .sort((a, b) => a.eps - b.eps)
        .map((r) => ({
          eps: r.eps,
          noise_pct: Number(r.noise_pct.toFixed(2)),
          val_recall: Number((r.val_recall * 100).toFixed(2)),
          val_f1: Number((r.val_f1 * 100).toFixed(2)),
        })),
    [rows, activeMs]
  );

  return (
    <Card
      title={`Sensibilidad al Radio Épsilon (min_samples = ${activeMs})`}
      subtitle="Muestra el compromiso entre reducir el ruido/falsas alarmas y preservar el Recall."
      rightSlot={
        <div className="flex gap-1 bg-slate-100 p-1 rounded-lg border border-slate-200">
          {msOptions.map((ms) => (
            <button
              key={ms}
              type="button"
              onClick={() => setActiveMs(ms)}
              className={`px-2.5 py-1 rounded-md text-[11px] font-medium transition ${
                activeMs === ms
                  ? "bg-white text-blue-700 shadow-sm"
                  : "text-slate-600"
              }`}
            >
              min={ms}
            </button>
          ))}
        </div>
      }
    >
      <div className="h-72 w-full">
        <ResponsiveContainer width="100%" height="100%">
          <LineChart data={series} margin={{ top: 12, right: 16, left: 0, bottom: 12 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
            <XAxis
              dataKey="eps"
              tick={{ fontSize: 11, fill: "#475569" }}
              label={{
                value: "Radio ε",
                position: "insideBottom",
                offset: -6,
                fontSize: 11,
                fill: "#64748b",
              }}
            />
            <YAxis unit="%" tick={{ fontSize: 11, fill: "#475569" }} />
            <Tooltip formatter={(v: number) => `${v}%`} labelFormatter={(l) => `ε = ${l}`} />
            <Legend wrapperStyle={{ fontSize: 11 }} />
            <ReferenceLine
              x={selectedEps}
              stroke="#2563eb"
              strokeDasharray="4 4"
              label={{
                value: `Elegido ε=${selectedEps}`,
                position: "top",
                fontSize: 10,
                fill: "#2563eb",
              }}
            />
            <Line
              type="monotone"
              dataKey="noise_pct"
              name="% Ruido en Train"
              stroke="#f59e0b"
              strokeWidth={2}
              dot={{ r: 3 }}
            />
            <Line
              type="monotone"
              dataKey="val_recall"
              name="Recall Validación (%)"
              stroke="#0ea5e9"
              strokeWidth={2}
              dot={{ r: 3 }}
            />
            <Line
              type="monotone"
              dataKey="val_f1"
              name="F1 Validación (%)"
              stroke="#10b981"
              strokeWidth={2.5}
              dot={{ r: 4 }}
            />
          </LineChart>
        </ResponsiveContainer>
      </div>
    </Card>
  );
}
