// Responsabilidad: Botonera rápida para cargar muestras de prueba (legítima, fraude o aleatoria).

import React from "react";
import { Shuffle } from "lucide-react";

interface SampleButtonsProps {
  onLoadLegit: () => void;
  onLoadFraud: () => void;
  onLoadRandom: () => void;
}

export function SampleButtons({
  onLoadLegit,
  onLoadFraud,
  onLoadRandom,
}: SampleButtonsProps) {
  return (
    <div className="flex flex-wrap gap-2">
      <button
        type="button"
        onClick={onLoadLegit}
        className="px-3 py-1.5 rounded-lg text-xs font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200 hover:bg-emerald-100 transition"
      >
        + Cargar Legítima
      </button>
      <button
        type="button"
        onClick={onLoadFraud}
        className="px-3 py-1.5 rounded-lg text-xs font-semibold bg-rose-50 text-rose-700 border border-rose-200 hover:bg-rose-100 transition"
      >
        + Cargar Fraude
      </button>
      <button
        type="button"
        onClick={onLoadRandom}
        className="px-3 py-1.5 rounded-lg text-xs font-semibold bg-slate-100 text-slate-700 border border-slate-200 hover:bg-slate-200 transition inline-flex items-center gap-1"
      >
        <Shuffle className="w-3.5 h-3.5" />
        Aleatorio
      </button>
    </div>
  );
}
