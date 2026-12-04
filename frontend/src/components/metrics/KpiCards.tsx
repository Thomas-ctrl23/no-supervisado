// Responsabilidad: Muestra las tarjetas KPI del conjunto de prueba, parámetros elegidos y advertencias estadísticas.

import React from "react";
import { AlertCircle, CheckCircle2 } from "lucide-react";
import { formatDecimal, formatInteger, formatPct } from "../../lib/format";
import { MetricsData } from "../../lib/types";
import { Badge } from "../ui/Badge";
import { Card } from "../ui/Card";

interface KpiCardsProps {
  metrics: MetricsData;
}

export function KpiCards({ metrics }: KpiCardsProps) {
  const test = metrics.test;
  const cm = test.confusion_matrix;
  const summary = metrics.dataset_summary;

  return (
    <div className="space-y-4">
      <div className="bg-blue-50/70 border border-blue-200 rounded-xl p-4 flex flex-col md:flex-row md:items-center justify-between gap-3 text-xs">
        <div className="flex items-start gap-2.5 text-slate-700">
          <CheckCircle2 className="w-4 h-4 text-blue-600 shrink-0 mt-0.5" />
          <div>
            <strong className="text-slate-900 block">
              Evaluado sobre transacciones no vistas durante el entrenamiento
            </strong>
            <span>
              Conjunto de prueba estratificado con prevalencia real de fraude (
              {formatPct(test.prevalence, 2)} · {test.actual_fraud_count} fraudes
              en {formatInteger(test.total_transactions)} transacciones).
            </span>
          </div>
        </div>
        <Badge variant="amber" className="shrink-0">
          <AlertCircle className="w-3.5 h-3.5 mr-1" />
          Con {test.actual_fraud_count} fraudes en prueba las métricas tienen alta incertidumbre
        </Badge>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <Card className="p-5">
          <span className="text-xs font-medium text-slate-500 block">
            Precision (Prueba)
          </span>
          <span className="text-2xl font-bold text-slate-900 font-mono mt-1 block">
            {formatPct(test.precision)}
          </span>
          <span className="text-[11px] text-slate-400 mt-1 block">
            {cm.true_positives} TP de {cm.true_positives + cm.false_positives}{" "}
            alertas
          </span>
        </Card>

        <Card className="p-5">
          <span className="text-xs font-medium text-slate-500 block">
            Recall / Sensibilidad
          </span>
          <span className="text-2xl font-bold text-blue-600 font-mono mt-1 block">
            {formatPct(test.recall)}
          </span>
          <span className="text-[11px] text-slate-400 mt-1 block">
            {cm.true_positives} de {test.actual_fraud_count} fraudes detectados
          </span>
        </Card>

        <Card className="p-5">
          <span className="text-xs font-medium text-slate-500 block">
            F1-Score
          </span>
          <span className="text-2xl font-bold text-slate-900 font-mono mt-1 block">
            {formatPct(test.f1_score)}
          </span>
          <span className="text-[11px] text-slate-400 mt-1 block">
            Media armónica Precision–Recall
          </span>
        </Card>

        <Card className="p-5">
          <span className="text-xs font-medium text-slate-500 block">
            PR-AUC (Average Precision)
          </span>
          <span className="text-2xl font-bold text-emerald-700 font-mono mt-1 block">
            {formatDecimal(test.pr_auc, 4)}
          </span>
          <span className="text-[11px] text-slate-400 mt-1 block">
            Baseline aleatorio ≈ {formatDecimal(test.prevalence, 4)}
          </span>
        </Card>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Card className="p-5">
          <span className="text-xs font-medium text-slate-500 block">
            Hiperparámetros Seleccionados
          </span>
          <span className="text-lg font-bold text-slate-900 font-mono mt-1 block">
            ε = {metrics.eps.toFixed(1)} · min_samples = {metrics.min_samples}
          </span>
          <span className="text-[11px] text-slate-400 mt-1 block">
            PCA({metrics.n_pca_components ?? 10}) ajustado solo en train
          </span>
        </Card>

        <Card className="p-5">
          <span className="text-xs font-medium text-slate-500 block">
            Core Samples Exportados
          </span>
          <span className="text-lg font-bold text-slate-900 font-mono mt-1 block">
            {formatInteger(summary?.core_samples_count ?? 5000)} /{" "}
            {formatInteger(summary?.core_samples_total ?? 19824)}
          </span>
          <span className="text-[11px] text-slate-400 mt-1 block">
            Submuestra uniforme con semilla fija
          </span>
        </Card>

        <Card className="p-5">
          <span className="text-xs font-medium text-slate-500 block">
            Costo Operativo (Falsas Alarmas)
          </span>
          <span className="text-lg font-bold text-amber-700 font-mono mt-1 block">
            {formatInteger(test.estimated_false_alarms_per_100k_transactions)} /
            100k
          </span>
          <span className="text-[11px] text-slate-400 mt-1 block">
            Tasa FP = {formatPct(test.false_positive_rate)} ({cm.false_positives}{" "}
            FP)
          </span>
        </Card>
      </div>
    </div>
  );
}
