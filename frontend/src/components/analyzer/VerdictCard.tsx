// Responsabilidad: Tarjeta de veredicto que compara la distancia al core sample contra épsilon (ε).

import React from "react";
import { ShieldAlert, ShieldCheck, Info } from "lucide-react";
import { PredictionResult } from "../../lib/types";
import { Card } from "../ui/Card";
import { ErrorAlert } from "../ui/ErrorAlert";

interface VerdictCardProps {
  result: PredictionResult | null;
  loading: boolean;
  error: string | null;
  onRetry?: () => void;
}

export function VerdictCard({
  result,
  loading,
  error,
  onRetry,
}: VerdictCardProps) {
  return (
    <Card title="Veredicto del Motor DBSCAN" className="h-full flex flex-col justify-between">
      {error && <ErrorAlert message={error} onRetry={onRetry} />}

      {!error && loading && (
        <div className="py-12 text-center text-xs text-slate-500">
          Calculando proyección PCA(10) y distancia al core sample más cercano...
        </div>
      )}

      {!error && !loading && !result && (
        <div className="py-10 text-center space-y-2 text-slate-500">
          <Info className="w-8 h-8 mx-auto text-blue-500/80" />
          <p className="text-sm font-medium text-slate-700">
            Esperando transacción
          </p>
          <p className="text-xs max-w-xs mx-auto">
            Carga una muestra legítima o fraudulenta y presiona &ldquo;Analizar
            Transacción&rdquo; para inspeccionar su distancia al núcleo denso.
          </p>
        </div>
      )}

      {!error && !loading && result && (
        <div className="space-y-4">
          <div
            className={`p-4 rounded-xl border flex items-center gap-3 ${
              result.is_fraud
                ? "bg-rose-50 border-rose-200 text-rose-800"
                : "bg-emerald-50 border-emerald-200 text-emerald-800"
            }`}
          >
            {result.is_fraud ? (
              <ShieldAlert className="w-8 h-8 text-rose-600 shrink-0" />
            ) : (
              <ShieldCheck className="w-8 h-8 text-emerald-600 shrink-0" />
            )}
            <div>
              <span className="text-[10px] uppercase tracking-wider font-semibold opacity-80 block">
                Clasificación
              </span>
              <span className="text-xl font-bold tracking-tight">
                {result.label}
              </span>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3 text-xs">
            <div className="p-3 bg-slate-50 border border-slate-200 rounded-xl">
              <span className="text-slate-500 block text-[11px]">
                Distancia al Core
              </span>
              <span className="text-base font-bold font-mono text-slate-900">
                {result.distance_to_nearest_core.toFixed(4)}
              </span>
            </div>

            <div className="p-3 bg-slate-50 border border-slate-200 rounded-xl">
              <span className="text-slate-500 block text-[11px]">
                Umbral Épsilon (ε)
              </span>
              <span className="text-base font-bold font-mono text-blue-700">
                {result.eps.toFixed(2)}
              </span>
            </div>

            <div className="col-span-2 p-3 bg-slate-50 border border-slate-200 rounded-xl flex items-center justify-between">
              <span className="text-slate-500 text-[11px]">
                Score de Anomalía (ratio distancia / ε)
              </span>
              <span className="text-sm font-bold font-mono text-slate-900">
                {result.anomaly_score.toFixed(4)}
              </span>
            </div>
          </div>

          <p className="text-[11px] text-slate-500 leading-relaxed">
            {result.is_fraud
              ? `La distancia (${result.distance_to_nearest_core.toFixed(3)}) supera el radio de densidad ε = ${result.eps.toFixed(1)}; el punto cae fuera de los vecindarios normales.`
              : `La distancia (${result.distance_to_nearest_core.toFixed(3)}) está dentro del radio ε = ${result.eps.toFixed(1)} de un núcleo denso conocido.`}
          </p>
        </div>
      )}
    </Card>
  );
}
