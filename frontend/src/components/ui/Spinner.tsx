// Responsabilidad: Indicador visual de carga para peticiones asíncronas a la API.

import React from "react";

interface SpinnerProps {
  label?: string;
}

export function Spinner({ label = "Cargando..." }: SpinnerProps) {
  return (
    <div className="flex flex-col items-center justify-center py-12 gap-3 text-slate-500">
      <div className="w-7 h-7 border-2 border-blue-600 border-t-transparent rounded-full animate-spin" />
      <span className="text-xs font-medium">{label}</span>
    </div>
  );
}
