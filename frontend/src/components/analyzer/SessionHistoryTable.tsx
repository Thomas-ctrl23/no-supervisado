// Responsabilidad: Tabla del historial de predicciones individuales realizadas en la sesión actual.

import React from "react";
import { formatCurrency } from "../../lib/format";
import { HistoryItem } from "../../lib/types";
import { Badge } from "../ui/Badge";
import { Card } from "../ui/Card";

interface SessionHistoryTableProps {
  history: HistoryItem[];
}

export function SessionHistoryTable({ history }: SessionHistoryTableProps) {
  if (history.length === 0) return null;

  return (
    <Card title="Historial de Predicciones en la Sesión">
      <div className="overflow-x-auto">
        <table className="w-full text-left text-xs text-slate-600">
          <thead className="bg-slate-50 text-slate-500 uppercase text-[10px] border-b border-slate-200">
            <tr>
              <th className="py-2.5 px-3">Monto</th>
              <th className="py-2.5 px-3">Tiempo (s)</th>
              <th className="py-2.5 px-3">Distancia al Core</th>
              <th className="py-2.5 px-3">Score Anomalía</th>
              <th className="py-2.5 px-3">Resultado</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 font-mono">
            {history.map((item) => (
              <tr key={item.id} className="hover:bg-slate-50/80 transition">
                <td className="py-2.5 px-3 text-slate-900 font-bold">
                  {formatCurrency(item.amount)}
                </td>
                <td className="py-2.5 px-3">{item.time}</td>
                <td className="py-2.5 px-3">
                  {item.distance_to_nearest_core.toFixed(4)}
                </td>
                <td className="py-2.5 px-3">{item.anomaly_score.toFixed(4)}</td>
                <td className="py-2.5 px-3 font-sans">
                  <Badge variant={item.is_fraud ? "rose" : "emerald"}>
                    {item.label}
                  </Badge>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </Card>
  );
}
