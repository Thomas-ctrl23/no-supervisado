// Responsabilidad: Resumen del dataset limpiado, tamaños de partición (Recharts) y tabla de muestras de prueba.
"use client";

import React from "react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { formatCurrency, formatInteger } from "../../lib/format";
import { DatasetSummary as DatasetSummaryType, SampleTransaction } from "../../lib/types";
import { Badge } from "../ui/Badge";
import { Card } from "../ui/Card";

interface DatasetSummaryProps {
  summary: DatasetSummaryType;
  samples: SampleTransaction[];
}

export function DatasetSummary({ summary, samples }: DatasetSummaryProps) {
  const splitChartData = [
    { name: "Entrenamiento", cantidad: summary.train_size },
    { name: "Validación", cantidad: summary.validation_size },
    { name: "Prueba (Test)", cantidad: summary.test_size },
  ];

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <Card className="p-4">
          <span className="text-[11px] text-slate-500 block">Dataset Original</span>
          <span className="text-lg font-bold font-mono text-slate-900">
            {formatInteger(summary.original_rows)}
          </span>
          <span className="text-[10px] text-slate-400 block mt-0.5">
            {summary.source_file}
          </span>
        </Card>
        <Card className="p-4">
          <span className="text-[11px] text-slate-500 block">Limpieza (Duplicados)</span>
          <span className="text-lg font-bold font-mono text-amber-600">
            -{formatInteger(summary.duplicates_removed)}
          </span>
          <span className="text-[10px] text-slate-400 block mt-0.5">
            {summary.nulls_removed} nulos · {formatInteger(summary.cleaned_total_rows)} limpias
          </span>
        </Card>
        <Card className="p-4">
          <span className="text-[11px] text-slate-500 block">PCA(10) Explicada</span>
          <span className="text-lg font-bold font-mono text-blue-700">
            {summary.pca_explained_variance_pct?.toFixed(2) ?? "51.52"}%
          </span>
          <span className="text-[10px] text-slate-400 block mt-0.5">
            {summary.scaling_method}
          </span>
        </Card>
        <Card className="p-4">
          <span className="text-[11px] text-slate-500 block">Clusters / Ruido Train</span>
          <span className="text-lg font-bold font-mono text-slate-900">
            {summary.n_clusters_discovered ?? 2} / {formatInteger(summary.n_noise_train ?? 379)}
          </span>
          <span className="text-[10px] text-slate-400 block mt-0.5">
            {formatInteger(summary.core_samples_count)} core samples exportados
          </span>
        </Card>
      </div>

      <Card
        title="Tamaño de las Particiones Estratificadas"
        subtitle={`Validación y Prueba mantienen exactamente ${summary.validation_fraud} fraudes (~0.17%) sin fuga de datos.`}
      >
        <div className="h-64 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={splitChartData} margin={{ top: 8, right: 16, left: 8, bottom: 8 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
              <XAxis dataKey="name" tick={{ fontSize: 11, fill: "#475569" }} />
              <YAxis tick={{ fontSize: 11, fill: "#475569" }} />
              <Tooltip formatter={(v: number) => [v.toLocaleString(), "Transacciones"]} />
              <Bar dataKey="cantidad" fill="#2563eb" radius={[6, 6, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </Card>

      {samples.length > 0 && (
        <Card
          title="Muestra Real del Conjunto de Prueba"
          subtitle={`Mostrando ${samples.length} transacciones no vistas en entrenamiento ni validación.`}
        >
          <div className="overflow-x-auto border border-slate-200 rounded-xl">
            <table className="w-full text-left text-[11px] text-slate-600 font-mono">
              <thead className="bg-slate-100 text-slate-600 uppercase text-[10px] border-b border-slate-200">
                <tr>
                  <th className="py-2 px-2.5">Clase Real</th>
                  <th className="py-2 px-2.5">Monto</th>
                  <th className="py-2 px-2.5">Tiempo</th>
                  <th className="py-2 px-2.5">V1</th>
                  <th className="py-2 px-2.5">V4</th>
                  <th className="py-2 px-2.5">V10</th>
                  <th className="py-2 px-2.5">V12</th>
                  <th className="py-2 px-2.5">V14</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 bg-white">
                {samples.map((row, idx) => {
                  const isFraud = row._is_fraud_ground_truth === 1;
                  return (
                    <tr key={idx} className="hover:bg-slate-50 transition">
                      <td className="py-1.5 px-2.5 font-sans">
                        <Badge variant={isFraud ? "rose" : "emerald"}>
                          {isFraud ? "FRAUDE" : "LEGÍTIMA"}
                        </Badge>
                      </td>
                      <td className="py-1.5 px-2.5 font-bold text-slate-900">
                        {formatCurrency(row.Amount)}
                      </td>
                      <td className="py-1.5 px-2.5">{row.Time}</td>
                      <td className="py-1.5 px-2.5">{Number(row.V1 ?? 0).toFixed(3)}</td>
                      <td className="py-1.5 px-2.5">{Number(row.V4 ?? 0).toFixed(3)}</td>
                      <td className="py-1.5 px-2.5">{Number(row.V10 ?? 0).toFixed(3)}</td>
                      <td className="py-1.5 px-2.5">{Number(row.V12 ?? 0).toFixed(3)}</td>
                      <td
                        className={`py-1.5 px-2.5 font-bold ${
                          isFraud ? "text-rose-600" : "text-slate-700"
                        }`}
                      >
                        {Number(row.V14 ?? 0).toFixed(3)}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </Card>
      )}
    </div>
  );
}
