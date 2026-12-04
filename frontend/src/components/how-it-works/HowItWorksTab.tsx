// Responsabilidad: Explica los fundamentos teóricos de PCA, DBSCAN, Core Samples y la regla de épsilon.

import React from "react";
import { DEFAULT_EPS } from "../../lib/constants";
import { Card } from "../ui/Card";

interface HowItWorksTabProps {
  eps?: number;
}

export function HowItWorksTab({ eps = DEFAULT_EPS }: HowItWorksTabProps) {
  return (
    <Card className="space-y-4 text-slate-600 text-sm leading-relaxed">
      <h2 className="text-xl font-bold text-slate-900">
        Fundamentos del Sistema de Seguridad con DBSCAN
      </h2>
      <p>
        En seguridad informática y financiera, los atacantes cambian
        constantemente sus estrategias, haciendo que las reglas estáticas o
        modelos supervisados entrenados sobre fraudes pasados pierdan vigencia.
        Este sistema emplea{" "}
        <strong className="text-blue-600">Aprendizaje No Supervisado</strong>{" "}
        con el algoritmo{" "}
        <strong className="text-slate-900">
          DBSCAN (Density-Based Spatial Clustering of Applications with Noise)
        </strong>
        .
      </p>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pt-2">
        <div className="bg-slate-50 p-4 rounded-xl border border-slate-200">
          <h4 className="font-semibold text-slate-900 mb-1">1. Reducción PCA</h4>
          <p className="text-xs text-slate-500">
            Se comprimen las 30 características originales (Time, V1..V28, Amount)
            en 10 componentes principales ajustados solo en entrenamiento,
            reteniendo 51.52% de la varianza y evitando la maldición de la
            dimensionalidad.
          </p>
        </div>

        <div className="bg-slate-50 p-4 rounded-xl border border-slate-200">
          <h4 className="font-semibold text-slate-900 mb-1">2. Core Samples</h4>
          <p className="text-xs text-slate-500">
            DBSCAN descubre las regiones densas del comportamiento normal sin
            usar la etiqueta Class durante el ajuste. Los puntos centrales de
            estas zonas se exportan como <em>Core Samples</em> (5,000 de 19,824).
          </p>
        </div>

        <div className="bg-slate-50 p-4 rounded-xl border border-slate-200">
          <h4 className="font-semibold text-slate-900 mb-1">
            3. Regla del Épsilon (ε)
          </h4>
          <p className="text-xs text-slate-500">
            Cada transacción nueva mide su distancia euclidiana en PCA(10) al
            core sample más cercano. Si supera{" "}
            <strong className="text-slate-900">ε = {eps.toFixed(1)}</strong>, se
            clasifica como <strong className="text-rose-600">FRAUDE</strong>{" "}
            (anomalía de baja densidad); de lo contrario es{" "}
            <strong className="text-emerald-700">LEGÍTIMA</strong>.
          </p>
        </div>
      </div>

      <div className="bg-blue-50/60 border border-blue-200 rounded-xl p-4 text-xs text-slate-700">
        <strong className="text-slate-900">Nota metodológica:</strong> la
        etiqueta <code>Class</code> nunca participa en <code>StandardScaler</code>,{" "}
        <code>PCA</code> ni <code>DBSCAN</code>; únicamente se consulta al
        final para validar y reportar métricas en particiones estratificadas sin
        fuga de datos con prevalencia real (~0.17%).
      </div>
    </Card>
  );
}
