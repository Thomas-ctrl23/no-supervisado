// Responsabilidad: Encabezado principal del dashboard con título e indicador de estado del modelo.

import React from "react";
import { Activity, AlertTriangle } from "lucide-react";
import { DEFAULT_EPS } from "../../lib/constants";
import { HealthResponse } from "../../lib/types";
import { Badge } from "../ui/Badge";

interface HeaderProps {
  health: HealthResponse | null;
  modelUnavailableAlert: string | null;
}

export function Header({ health, modelUnavailableAlert }: HeaderProps) {
  const isModelDown =
    Boolean(modelUnavailableAlert) || (health !== null && !health.model_loaded);

  return (
    <div className="space-y-4">
      <header className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-slate-200 pb-6">
        <div>
          <div className="flex items-center gap-3">
            <div className="p-2.5 bg-blue-600 rounded-xl text-white shadow-sm">
              <Activity className="w-6 h-6" />
            </div>
            <div>
              <h1 className="text-2xl font-bold tracking-tight text-slate-900">
                Detector de Fraude con DBSCAN
              </h1>
              <p className="text-sm text-slate-500">
                Aprendizaje No Supervisado · StandardScaler + PCA(10) + Core Samples
              </p>
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Badge variant={isModelDown ? "rose" : "blue"}>
            {isModelDown
              ? "Modelo 503 No Cargado"
              : `ε = ${(health?.eps ?? DEFAULT_EPS).toFixed(1)} · ${
                  health?.num_core_samples?.toLocaleString() ?? "5,000"
                } Core Samples`}
          </Badge>
        </div>
      </header>

      {isModelDown && (
        <div className="bg-rose-50 border border-rose-200 rounded-xl p-4 flex items-start gap-3 text-rose-800 text-xs">
          <AlertTriangle className="w-5 h-5 text-rose-600 shrink-0 mt-0.5" />
          <div>
            <strong className="font-semibold block text-rose-900">
              Modelo no disponible (HTTP 503)
            </strong>
            <span>
              {modelUnavailableAlert ||
                health?.message ||
                "Los artefactos entrenados del modelo no están cargados en el servidor. Ejecuta training/train.py antes de predecir."}
            </span>
          </div>
        </div>
      )}
    </div>
  );
}
