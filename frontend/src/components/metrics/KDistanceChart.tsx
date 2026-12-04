// Responsabilidad: Gráfica de curva k-distance ordenada para inspeccionar el codo y el umbral ε.
"use client";

import React from "react";
import {
  CartesianGrid,
  Line,
  LineChart,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { ChartsData } from "../../lib/types";
import { Card } from "../ui/Card";

interface KDistanceChartProps {
  kDistance: ChartsData["k_distance"];
}

export function KDistanceChart({ kDistance }: KDistanceChartProps) {
  const data = kDistance.distances.map((dist, idx) => ({
    idx: idx + 1,
    distance: dist,
  }));

  return (
    <Card
      title={`Gráfica k-distance (k = ${kDistance.k} vecinos en PCA)`}
      subtitle={`Puntos ordenados por distancia creciente al ${kDistance.k}.º vecino más cercano; referencia horizontal en ε = ${kDistance.eps.toFixed(1)}.`}
    >
      <div className="h-72 w-full">
        <ResponsiveContainer width="100%" height="100%">
          <LineChart data={data} margin={{ top: 12, right: 16, left: 0, bottom: 12 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
            <XAxis
              dataKey="idx"
              tick={{ fontSize: 10, fill: "#475569" }}
              label={{
                value: "Percentil / Índice ordenado (muestra de 300 pts)",
                position: "insideBottom",
                offset: -6,
                fontSize: 11,
                fill: "#64748b",
              }}
            />
            <YAxis tick={{ fontSize: 11, fill: "#475569" }} />
            <Tooltip
              formatter={(v: number) => [v.toFixed(4), `Distancia k=${kDistance.k}`]}
              labelFormatter={(l) => `Punto ordenado #${l}`}
            />
            <ReferenceLine
              y={kDistance.eps}
              stroke="#dc2626"
              strokeDasharray="4 4"
              label={{
                value: `ε = ${kDistance.eps.toFixed(1)}`,
                position: "insideTopLeft",
                fontSize: 11,
                fill: "#dc2626",
              }}
            />
            <Line
              type="monotone"
              dataKey="distance"
              name="Distancia k-ésimo vecino"
              stroke="#2563eb"
              strokeWidth={2}
              dot={false}
            />
          </LineChart>
        </ResponsiveContainer>
      </div>
    </Card>
  );
}
