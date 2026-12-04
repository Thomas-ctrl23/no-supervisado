// Responsabilidad: Gráficas comparativas por partición (Train, Validación, Prueba) y falsas alarmas por 100k.
"use client";

import React from "react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { ChartsData } from "../../lib/types";
import { Card } from "../ui/Card";

interface SplitComparisonChartProps {
  splitMetrics: ChartsData["split_metrics"];
}

export function SplitComparisonChart({
  splitMetrics,
}: SplitComparisonChartProps) {
  const perfData = [
    {
      split: "Entrenamiento",
      Precision: Number((splitMetrics.train.precision * 100).toFixed(2)),
      Recall: Number((splitMetrics.train.recall * 100).toFixed(2)),
      F1: Number((splitMetrics.train.f1 * 100).toFixed(2)),
    },
    {
      split: "Validación",
      Precision: Number((splitMetrics.validation.precision * 100).toFixed(2)),
      Recall: Number((splitMetrics.validation.recall * 100).toFixed(2)),
      F1: Number((splitMetrics.validation.f1 * 100).toFixed(2)),
    },
    {
      split: "Prueba (Test)",
      Precision: Number((splitMetrics.test.precision * 100).toFixed(2)),
      Recall: Number((splitMetrics.test.recall * 100).toFixed(2)),
      F1: Number((splitMetrics.test.f1 * 100).toFixed(2)),
    },
  ];

  const alarmData = [
    {
      split: "Entrenamiento",
      falsas_alarmas: Math.round(splitMetrics.train.false_alarms_per_100k),
    },
    {
      split: "Validación",
      falsas_alarmas: Math.round(splitMetrics.validation.false_alarms_per_100k),
    },
    {
      split: "Prueba (Test)",
      falsas_alarmas: Math.round(splitMetrics.test.false_alarms_per_100k),
    },
  ];

  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
      <Card
        title="Precision, Recall y F1 por Partición (%)"
        subtitle="Nota: Train muestra mayor Precision artificial por su prevalencia muestreada (~1.63% vs ~0.17%)."
      >
        <div className="h-72 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={perfData} margin={{ top: 8, right: 12, left: 0, bottom: 8 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
              <XAxis dataKey="split" tick={{ fontSize: 11, fill: "#475569" }} />
              <YAxis unit="%" tick={{ fontSize: 11, fill: "#475569" }} />
              <Tooltip formatter={(v: number) => `${v}%`} />
              <Legend wrapperStyle={{ fontSize: 11 }} />
              <Bar dataKey="Precision" fill="#2563eb" radius={[4, 4, 0, 0]} />
              <Bar dataKey="Recall" fill="#0ea5e9" radius={[4, 4, 0, 0]} />
              <Bar dataKey="F1" fill="#10b981" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </Card>

      <Card
        title="Falsas Alarmas Estimadas por cada 100,000 Transacciones"
        subtitle="Impacto operativo esperado en producción bajo prevalencia real."
      >
        <div className="h-72 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={alarmData} margin={{ top: 8, right: 12, left: 8, bottom: 8 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
              <XAxis dataKey="split" tick={{ fontSize: 11, fill: "#475569" }} />
              <YAxis tick={{ fontSize: 11, fill: "#475569" }} />
              <Tooltip
                formatter={(v: number) => [`${v.toLocaleString()} alertas`, "Por 100k tx"]}
              />
              <Bar
                dataKey="falsas_alarmas"
                name="Falsas alarmas / 100k"
                fill="#f59e0b"
                radius={[6, 6, 0, 0]}
              />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </Card>
    </div>
  );
}
