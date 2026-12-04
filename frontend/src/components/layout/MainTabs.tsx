// Responsabilidad: Barra de navegación de las 3 pestañas principales (sin predicción por lote).
"use client";

import React from "react";
import { Layers } from "lucide-react";
import { MAIN_TABS } from "../../lib/constants";
import { MainTabId } from "../../lib/types";

interface MainTabsProps {
  activeTab: MainTabId;
  onChange: (tab: MainTabId) => void;
}

export function MainTabs({ activeTab, onChange }: MainTabsProps) {
  return (
    <nav className="flex space-x-2 border-b border-slate-200 pb-3 overflow-x-auto">
      {MAIN_TABS.map((tab) => {
        const isActive = activeTab === tab.id;
        return (
          <button
            key={tab.id}
            type="button"
            onClick={() => onChange(tab.id)}
            className={`px-4 py-2 rounded-lg text-sm font-medium transition whitespace-nowrap inline-flex items-center gap-2 ${
              isActive
                ? "bg-blue-600 text-white shadow-sm"
                : "text-slate-600 hover:bg-slate-200/70"
            }`}
          >
            <Layers className="w-4 h-4 opacity-80" />
            {tab.label}
          </button>
        );
      })}
    </nav>
  );
}
