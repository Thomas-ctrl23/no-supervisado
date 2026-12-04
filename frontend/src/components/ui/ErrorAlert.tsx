// Responsabilidad: Alerta de error con botón opcional de reintento para fallos HTTP o 503.

import React from "react";
import { AlertTriangle, RotateCcw } from "lucide-react";

interface ErrorAlertProps {
  title?: string;
  message: string;
  onRetry?: () => void;
}

export function ErrorAlert({
  title = "Error al consultar el backend",
  message,
  onRetry,
}: ErrorAlertProps) {
  return (
    <div className="bg-rose-50 border border-rose-200 rounded-xl p-4 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 text-rose-800">
      <div className="flex items-start gap-2.5 text-xs">
        <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
        <div>
          <strong className="block font-semibold text-rose-900">{title}</strong>
          <span className="text-rose-700">{message}</span>
        </div>
      </div>
      {onRetry && (
        <button
          type="button"
          onClick={onRetry}
          className="px-3 py-1.5 rounded-lg bg-white border border-rose-200 hover:bg-rose-100 text-rose-700 text-xs font-medium inline-flex items-center gap-1.5 transition shrink-0"
        >
          <RotateCcw className="w-3.5 h-3.5" />
          Reintentar
        </button>
      )}
    </div>
  );
}
