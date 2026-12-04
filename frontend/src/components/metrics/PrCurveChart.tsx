// Responsabilidad: Curva Precision-Recall sobre el conjunto de prueba con línea base de prevalencia real.
"use client";

import React from "react";
import {
  Area,
  AreaChart,
  CartesianGrid,
  Legend,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { ChartsData } from "../../lib/types";
import { Card } from "../ui/Card";

interface PrCurveChartProps {
  prCurve: ChartsData["pr_curve"];
}

export function PrCurveChart({ prCurve }: PrCurveChartProps) {
  const data = prCurve.recall.map((rec, idx) => ({
    recall: Number((rec * 100).toFixed(1)),
    precision: Number(((prCurve.precision[idx] ?? 0) * 100).toFixed(2)),
  }));
  const baselinePct = Number((prCurve.baseline * 100).toFixed(3));

  return (
    <Card
      title={`Curva Precision–Recall en Prueba (PR-AUC = ${prCurve.average_precision.toFixed(4)})`}
      subtitle={`La línea punteada indica un clasificador aleatorio igual a la prevalencia real (${baselinePct}%).`}
    >
      <div className="h-72 w-full">
        <ResponsiveContainer width="100%" height="100%">
          <AreaChart data={data} margin={{ top: 10, right: 16, left: 0, bottom: 12 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
            <XAxis
              dataKey="recall"
              type="number"
              domain={[0, 100]}
              unit="%"
              tick={{ fontSize: 11, fill: "#475569" }}
              label={{
                value: "Recall (%)",
                position: "insideBottom",
                offset: -6,
                fontSize: 11,
                fill: "#64748b",
              }}
            />
            <YAxis
              domain={[0, 100]}
              unit="%"
              tick={{ fontSize: 11, fill: "#475569" }}
              label={{
                value: "Precision (%)",
                angle: -90,
                position: "insideLeft",
                fontSize: 11,
                fill: "#64748b",
              }}
            />
            <Tooltip
              formatter={(v: number) => [`${v}%`, "Precision"]}
              labelFormatter={(l) => `Recall: ${l}%`}
            />
            <Legend wrapperStyle={{ fontSize: 11 }} />
            <ReferenceLine
              y={baselinePct}
              stroke="#ef4444"
              strokeDasharray="4 4"
              label={{
                value: `Baseline (${baselinePct}%)`,
                position: "insideTopRight",
                fontSize: 10,
                fill: "#dc2626",
              }}
            />
            <Area
              type="monotone"
              dataKey="precision"
              name="Curva Precision-Recall"
              stroke="#2563eb"
              fill="#93c5fd"
              fillOpacity={0.35}
              strokeWidth={2}
            />
          </AreaChart>
        </ResponsiveContainer>
      </div>
    </Card>
  );
}
