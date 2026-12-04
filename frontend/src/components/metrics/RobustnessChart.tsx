// Responsabilidad: Visualiza estabilidad multi-semilla (Recharts BarChart), medias ± std e intervalos Bootstrap 95%.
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
import { formatPct } from "../../lib/format";
import { ChartsData } from "../../lib/types";
import { Card } from "../ui/Card";

interface RobustnessChartProps {
  robustness: ChartsData["robustness"];
}

export function RobustnessChart({ robustness }: RobustnessChartProps) {
  const seedRows = robustness.per_seed.map((s) => ({
    seed: `Semilla ${s.seed}`,
    Precision: Number((s.test_precision * 100).toFixed(2)),
    Recall: Number((s.test_recall * 100).toFixed(2)),
    F1: Number((s.test_f1 * 100).toFixed(2)),
  }));

  const summaryItems = [
    { key: "precision", label: "Precision", pct: true },
    { key: "recall", label: "Recall", pct: true },
    { key: "f1_score", label: "F1-Score", pct: true },
    { key: "pr_auc", label: "PR-AUC (AP)", pct: false },
    { key: "false_alarms_per_100k", label: "Falsas Alarmas / 100k", pct: false },
  ];

  const ci = robustness.bootstrap_ci_95;

  return (
    <div className="space-y-6">
      <Card
        title="Estabilidad en Prueba a través de 5 Semillas (%)"
        subtitle="Cada semilla repite muestreo, split, PCA, DBSCAN y selección de hiperparámetros de forma independiente."
      >
        {seedRows.length > 0 ? (
          <div className="h-72 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={seedRows} margin={{ top: 10, right: 16, left: 0, bottom: 8 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis dataKey="seed" tick={{ fontSize: 11, fill: "#475569" }} />
                <YAxis unit="%" tick={{ fontSize: 11, fill: "#475569" }} />
                <Tooltip formatter={(v: number) => `${v}%`} />
                <Legend wrapperStyle={{ fontSize: 11 }} />
                <Bar dataKey="Precision" fill="#2563eb" radius={[4, 4, 0, 0]} />
                <Bar dataKey="Recall" fill="#0ea5e9" radius={[4, 4, 0, 0]} />
                <Bar dataKey="F1" fill="#10b981" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        ) : (
          <p className="text-xs text-slate-500">
            No hay resultados multi-semilla disponibles en este artefacto.
          </p>
        )}
      </Card>

      <div className="grid grid-cols-2 md:grid-cols-5 gap-3">
        {summaryItems.map((item) => {
          const stat = robustness.summary_over_seeds?.[item.key];
          if (!stat) return null;
          const fmt = (v: number) =>
            item.pct
              ? `${(v * 100).toFixed(2)}%`
              : v.toFixed(item.key === "pr_auc" ? 4 : 1);
          return (
            <Card key={item.key} className="p-4">
              <span className="text-[11px] text-slate-500 block">
                {item.label}
              </span>
              <span className="text-sm font-bold font-mono text-slate-900 mt-1 block">
                {fmt(stat.mean)} ± {fmt(stat.std)}
              </span>
              <span className="text-[10px] font-mono text-slate-400 block mt-0.5">
                [{fmt(stat.min)} – {fmt(stat.max)}]
              </span>
            </Card>
          );
        })}
      </div>

      {ci?.precision && ci?.recall && (
        <Card
          title={`Intervalos de Confianza Bootstrap al 95% (B = ${ci.n_bootstrap})`}
          subtitle="Miden la incertidumbre por tamaño finito del conjunto de prueba (71 fraudes)."
        >
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
            {[
              { title: "Precision", stats: ci.precision, color: "bg-blue-600" },
              { title: "Recall", stats: ci.recall, color: "bg-emerald-600" },
            ].map((row) => (
              <div
                key={row.title}
                className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-2"
              >
                <div className="flex justify-between font-semibold text-slate-800">
                  <span>{row.title}</span>
                  <span className="font-mono text-blue-700">
                    {formatPct(row.stats.point_estimate)} · IC [
                    {formatPct(row.stats.ci_95_lower)},{" "}
                    {formatPct(row.stats.ci_95_upper)}]
                  </span>
                </div>
                <div className="relative h-2.5 bg-slate-200 rounded-full overflow-hidden">
                  <div
                    className={`absolute top-0 bottom-0 ${row.color} rounded-full opacity-75`}
                    style={{
                      left: `${Math.max(0, row.stats.ci_95_lower * 100)}%`,
                      width: `${Math.max(
                        2,
                        (row.stats.ci_95_upper - row.stats.ci_95_lower) * 100
                      )}%`,
                    }}
                  />
                </div>
              </div>
            ))}
          </div>
        </Card>
      )}
    </div>
  );
}
