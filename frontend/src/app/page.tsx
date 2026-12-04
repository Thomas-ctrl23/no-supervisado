// Responsabilidad: Página principal del dashboard que compone pestañas, hooks y vistas sin lógica de negocio.
"use client";

import React, { useState } from "react";
import { SessionHistoryTable } from "../components/analyzer/SessionHistoryTable";
import { TransactionForm } from "../components/analyzer/TransactionForm";
import { VerdictCard } from "../components/analyzer/VerdictCard";
import { HowItWorksTab } from "../components/how-it-works/HowItWorksTab";
import { Header } from "../components/layout/Header";
import { MainTabs } from "../components/layout/MainTabs";
import { MetricsTab } from "../components/metrics/MetricsTab";
import { useCharts } from "../hooks/useCharts";
import { useMetrics } from "../hooks/useMetrics";
import { usePrediction } from "../hooks/usePrediction";
import { useSamples } from "../hooks/useSamples";
import { MainTabId } from "../lib/types";

export default function FraudDashboardPage() {
  const [activeTab, setActiveTab] = useState<MainTabId>("analyzer");
  const { samples, health } = useSamples();
  const { metrics, loading: metricsLoading, error: metricsError, reload: reloadMetrics } = useMetrics();
  const { charts, loading: chartsLoading, error: chartsError, reload: reloadCharts } = useCharts();
  const prediction = usePrediction(samples);

  const handleRetryMetrics = () => {
    reloadMetrics();
    reloadCharts();
  };

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 p-4 md:p-8 max-w-6xl mx-auto space-y-6">
      <Header health={health} modelUnavailableAlert={prediction.modelUnavailableAlert} />
      <MainTabs activeTab={activeTab} onChange={setActiveTab} />

      {activeTab === "analyzer" && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <div className="lg:col-span-2">
              <TransactionForm
                formData={prediction.formData}
                loading={prediction.loading}
                onChange={prediction.handleInputChange}
                onLoadLegit={() => prediction.loadSample("legit")}
                onLoadFraud={() => prediction.loadSample("fraud")}
                onLoadRandom={prediction.loadRandom}
                onResetV={prediction.resetVFeatures}
                onSubmit={prediction.handlePredict}
              />
            </div>
            <div>
              <VerdictCard
                result={prediction.result}
                loading={prediction.loading}
                error={prediction.error}
                onRetry={prediction.handlePredict}
              />
            </div>
          </div>
          <SessionHistoryTable history={prediction.history} />
        </div>
      )}

      {activeTab === "metrics" && (
        <MetricsTab
          metrics={metrics}
          charts={charts}
          samples={samples}
          loading={metricsLoading || chartsLoading}
          error={metricsError || chartsError}
          lastPredictedDistance={prediction.result?.distance_to_nearest_core ?? null}
          onRetry={handleRetryMetrics}
        />
      )}

      {activeTab === "about" && <HowItWorksTab eps={metrics?.eps ?? health?.eps} />}
    </div>
  );
}
