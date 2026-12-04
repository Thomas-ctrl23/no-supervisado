// Responsabilidad: Contenedor principal de la pestaña Métricas del Modelo con sus 6 sub-pestañas.
"use client";

import React, { useState } from "react";
import { ChartsData, MetricsData, MetricsSubTabId, SampleTransaction } from "../../lib/types";
import { ErrorAlert } from "../ui/ErrorAlert";
import { Spinner } from "../ui/Spinner";
import { ConfusionMatrixChart } from "./ConfusionMatrixChart";
import { DatasetSummary } from "./DatasetSummary";
import { DistanceHistogram } from "./DistanceHistogram";
import { EpsSensitivityChart } from "./EpsSensitivityChart";
import { GridSearchHeatmap } from "./GridSearchHeatmap";
import { KDistanceChart } from "./KDistanceChart";
import { KpiCards } from "./KpiCards";
import { MetricsSubNav } from "./MetricsSubNav";
import { PrCurveChart } from "./PrCurveChart";
import { RobustnessChart } from "./RobustnessChart";
import { SplitComparisonChart } from "./SplitComparisonChart";

interface MetricsTabProps {
  metrics: MetricsData | null;
  charts: ChartsData | null;
  samples: SampleTransaction[];
  loading: boolean;
  error: string | null;
  lastPredictedDistance?: number | null;
  onRetry: () => void;
}

export function MetricsTab({
  metrics,
  charts,
  samples,
  loading,
  error,
  lastPredictedDistance = null,
  onRetry,
}: MetricsTabProps) {
  const [subTab, setSubTab] = useState<MetricsSubTabId>("summary");

  if (loading) {
    return <Spinner label="Cargando métricas y gráficas del modelo..." />;
  }

  if (error || !metrics || !charts) {
    return (
      <ErrorAlert
        title="No se pudieron cargar las métricas del modelo"
        message={
          error ||
          "Asegúrate de que backend/artifacts/metrics.json y charts_data.json estén generados."
        }
        onRetry={onRetry}
      />
    );
  }

  return (
    <div className="space-y-6">
      <MetricsSubNav activeSubTab={subTab} onChange={setSubTab} />

      {subTab === "summary" && <KpiCards metrics={metrics} />}

      {subTab === "performance" && (
        <div className="space-y-6">
          <ConfusionMatrixChart matrices={charts.confusion_matrices} />
          <SplitComparisonChart splitMetrics={charts.split_metrics} />
          <PrCurveChart prCurve={charts.pr_curve} />
        </div>
      )}

      {subTab === "distances" && (
        <DistanceHistogram
          histogram={charts.distance_histogram}
          lastPredictedDistance={lastPredictedDistance}
        />
      )}

      {subTab === "hyperparameters" && (
        <div className="space-y-6">
          <GridSearchHeatmap
            rows={charts.grid_search}
            selectedEps={metrics.eps}
            selectedMinSamples={metrics.min_samples}
          />
          <EpsSensitivityChart
            rows={charts.grid_search}
            selectedEps={metrics.eps}
            selectedMinSamples={metrics.min_samples}
          />
          <KDistanceChart kDistance={charts.k_distance} />
        </div>
      )}

      {subTab === "robustness" && (
        <RobustnessChart robustness={charts.robustness} />
      )}

      {subTab === "dataset" && (
        <DatasetSummary summary={charts.dataset_summary} samples={samples} />
      )}
    </div>
  );
}
