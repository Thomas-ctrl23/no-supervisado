// Responsabilidad: Histograma comparativo de distancias al core sample (Legítimas vs Fraudes) con umbral ε y marcador en vivo.
"use client";

import React, { useMemo, useState } from "react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { ChartsData } from "../../lib/types";
import { Badge } from "../ui/Badge";
import { Card } from "../ui/Card";

interface DistanceHistogramProps {
  histogram: ChartsData["distance_histogram"];
  lastPredictedDistance?: number | null;
}

function findBinIndex(value: number, edges: number[]): number {
  const nBins = edges.length - 1;
  if (nBins <= 0) return 0;
  for (let i = 0; i < nBins; i++) {
    if (value < edges[i + 1]) return i;
  }
  return nBins - 1;
}

export function DistanceHistogram({
  histogram,
  lastPredictedDistance = null,
}: DistanceHistogramProps) {
  const [scaleMode, setScaleMode] = useState<"pct" | "count">("pct");

  const { rows, epsBinLabel, txBinLabel, clampedNote } = useMemo(() => {
    const { bin_edges, legit_counts, fraud_counts, eps } = histogram;
    const totalLegit = legit_counts.reduce((a, b) => a + b, 0) || 1;
    const totalFraud = fraud_counts.reduce((a, b) => a + b, 0) || 1;
    const nBins = legit_counts.length;

    const built = legit_counts.map((lCount, i) => {
      const fCount = fraud_counts[i] ?? 0;
      const left = bin_edges[i] ?? 0;
      const label = i === nBins - 1 ? `${left.toFixed(1)}+` : left.toFixed(1);
      return {
        bin: label,
        range:
          i === nBins - 1
            ? `>= ${left.toFixed(2)}`
            : `[${left.toFixed(2)}, ${(bin_edges[i + 1] ?? left).toFixed(2)})`,
        legitVal:
          scaleMode === "pct"
            ? Number(((lCount / totalLegit) * 100).toFixed(2))
            : lCount,
        fraudVal:
          scaleMode === "pct"
            ? Number(((fCount / totalFraud) * 100).toFixed(2))
            : fCount,
        legitCount: lCount,
        fraudCount: fCount,
      };
    });

    const epsIdx = findBinIndex(eps, bin_edges);
    const maxEdge = bin_edges[bin_edges.length - 1] ?? 10;
    const hasTx =
      lastPredictedDistance !== null &&
      lastPredictedDistance !== undefined &&
      !Number.isNaN(lastPredictedDistance);
    const txIdx = hasTx
      ? findBinIndex(lastPredictedDistance as number, bin_edges)
      : -1;

    return {
      rows: built,
      epsBinLabel: built[epsIdx]?.bin ?? "",
      txBinLabel: txIdx >= 0 ? built[txIdx]?.bin ?? "" : null,
      clampedNote:
        hasTx && (lastPredictedDistance as number) >= maxEdge
          ? `Tu transacción (${(lastPredictedDistance as number).toFixed(2)}) supera ${maxEdge.toFixed(2)} y se agrupó en el último bin.`
          : null,
    };
  }, [histogram, scaleMode, lastPredictedDistance]);

  return (
    <Card
      title="Distribución de Distancias al Core Sample más Cercano (Prueba)"
      subtitle="Comparación de 40 intervalos entre transacciones legítimas y fraudes respecto al umbral ε."
      rightSlot={
        <div className="flex gap-1 bg-slate-100 p-1 rounded-lg border border-slate-200">
          {(["pct", "count"] as const).map((mode) => (
            <button
              key={mode}
              type="button"
              onClick={() => setScaleMode(mode)}
              className={`px-2.5 py-1 rounded-md text-[11px] font-medium transition ${
                scaleMode === mode ? "bg-white text-blue-700 shadow-sm" : "text-slate-600"
              }`}
            >
              {mode === "pct" ? "Proporción (%)" : "Conteo real"}
            </button>
          ))}
        </div>
      }
    >
      <div className="space-y-3">
        {lastPredictedDistance !== null && lastPredictedDistance !== undefined && (
          <div className="flex flex-wrap items-center justify-between gap-2 bg-blue-50 border border-blue-200 rounded-xl px-3.5 py-2 text-xs text-slate-700">
            <span>
              Última transacción analizada: distancia{" "}
              <strong className="font-mono text-blue-700">
                {lastPredictedDistance.toFixed(4)}
              </strong>{" "}
              (ε = {histogram.eps.toFixed(1)})
            </span>
            <Badge
              variant={
                lastPredictedDistance > histogram.eps ? "rose" : "emerald"
              }
            >
              {lastPredictedDistance > histogram.eps
                ? "Zona de Fraude (> ε)"
                : "Zona Normal (≤ ε)"}
            </Badge>
          </div>
        )}

        {clampedNote && (
          <p className="text-[11px] text-amber-700 bg-amber-50 border border-amber-200 rounded-lg px-3 py-1.5">
            {clampedNote}
          </p>
        )}

        <div className="h-80 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={rows} margin={{ top: 16, right: 16, left: 0, bottom: 16 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
              <XAxis dataKey="bin" tick={{ fontSize: 10, fill: "#475569" }} interval={3} label={{ value: "Distancia euclidiana en PCA(10)", position: "insideBottom", offset: -8, fontSize: 11, fill: "#64748b" }} />
              <YAxis unit={scaleMode === "pct" ? "%" : ""} tick={{ fontSize: 11, fill: "#475569" }} />
              <Tooltip formatter={(val: number, name: string) => scaleMode === "pct" ? [`${val}%`, name] : [val.toLocaleString(), name]} labelFormatter={(_, payload) => payload?.[0]?.payload?.range ? `Rango: ${payload[0].payload.range}` : ""} />
              <Legend wrapperStyle={{ fontSize: 11 }} />
              {epsBinLabel && (
                <ReferenceLine x={epsBinLabel} stroke="#dc2626" strokeWidth={2} strokeDasharray="4 4" label={{ value: `ε = ${histogram.eps.toFixed(1)}`, position: "top", fontSize: 11, fill: "#dc2626" }} />
              )}
              {txBinLabel && (
                <ReferenceLine x={txBinLabel} stroke="#1d4ed8" strokeWidth={2} label={{ value: "Tu transacción", position: "insideTopRight", fontSize: 11, fill: "#1d4ed8" }} />
              )}
              <Bar dataKey="legitVal" name="Legítimas" fill="#10b981" radius={[2, 2, 0, 0]} />
              <Bar dataKey="fraudVal" name="Fraudes" fill="#ef4444" radius={[2, 2, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>
    </Card>
  );
}
