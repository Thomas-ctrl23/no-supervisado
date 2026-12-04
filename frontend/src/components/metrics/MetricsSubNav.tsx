// Responsabilidad: Barra de navegación interna para las 6 sub-pestañas de Métricas del Modelo.
"use client";

import React from "react";
import { METRICS_SUB_TABS } from "../../lib/constants";
import { MetricsSubTabId } from "../../lib/types";

interface MetricsSubNavProps {
  activeSubTab: MetricsSubTabId;
  onChange: (subTab: MetricsSubTabId) => void;
}

export function MetricsSubNav({ activeSubTab, onChange }: MetricsSubNavProps) {
  return (
    <div className="flex flex-wrap gap-1.5 bg-slate-100 p-1.5 rounded-xl border border-slate-200">
      {METRICS_SUB_TABS.map((tab) => {
        const isActive = activeSubTab === tab.id;
        return (
          <button
            key={tab.id}
            type="button"
            onClick={() => onChange(tab.id)}
            className={`px-3 py-1.5 rounded-lg text-xs font-medium transition whitespace-nowrap ${
              isActive
                ? "bg-white text-blue-700 shadow-sm border border-slate-200"
                : "text-slate-600 hover:text-slate-900 hover:bg-slate-200/60"
            }`}
          >
            {tab.label}
          </button>
        );
      })}
    </div>
  );
}
