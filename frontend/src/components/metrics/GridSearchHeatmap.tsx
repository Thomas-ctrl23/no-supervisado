// Responsabilidad: Mapa de calor de la rejilla eps × min_samples en Validación destacando el óptimo.
"use client";

import React from "react";
import { GridSearchRow } from "../../lib/types";
import { Card } from "../ui/Card";

interface GridSearchHeatmapProps {
  rows: GridSearchRow[];
  selectedEps: number;
  selectedMinSamples: number;
}

function f1CellStyle(f1: number, maxF1: number): string {
  const ratio = maxF1 > 0 ? f1 / maxF1 : 0;
  if (ratio >= 0.9) return "bg-blue-600 text-white border-blue-700";
  if (ratio >= 0.7) return "bg-blue-400 text-white border-blue-500";
  if (ratio >= 0.45) return "bg-blue-200 text-slate-900 border-blue-300";
  if (ratio > 0.15) return "bg-blue-100 text-slate-800 border-blue-200";
  return "bg-slate-100 text-slate-500 border-slate-200";
}

export function GridSearchHeatmap({
  rows,
  selectedEps,
  selectedMinSamples,
}: GridSearchHeatmapProps) {
  const epsList = Array.from(new Set(rows.map((r) => r.eps))).sort(
    (a, b) => a - b
  );
  const msList = Array.from(new Set(rows.map((r) => r.min_samples))).sort(
    (a, b) => a - b
  );
  const maxF1 = rows.reduce((m, r) => Math.max(m, r.val_f1), 0);

  return (
    <Card
      title="Mapa de Calor de Rejilla en Validación (F1-Score)"
      subtitle="Celdas ordenadas por min_samples vs ε; el borde azul oscuro indica la configuración seleccionada."
    >
      <div className="overflow-x-auto">
        <table className="w-full text-xs border-separate border-spacing-1.5">
          <thead>
            <tr>
              <th className="text-left text-[11px] text-slate-500 px-2 py-1">
                min_samples \ ε
              </th>
              {epsList.map((eps) => (
                <th
                  key={eps}
                  className="text-center font-mono text-[11px] text-slate-700 px-2 py-1"
                >
                  {eps.toFixed(1)}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {msList.map((ms) => (
              <tr key={ms}>
                <td className="font-mono font-semibold text-slate-700 px-2 py-2">
                  min={ms}
                </td>
                {epsList.map((eps) => {
                  const cell = rows.find(
                    (r) => r.eps === eps && r.min_samples === ms
                  );
                  if (!cell) {
                    return (
                      <td
                        key={`${ms}-${eps}`}
                        className="text-center text-slate-300 border border-slate-100 rounded-lg p-2"
                      >
                        —
                      </td>
                    );
                  }
                  const isWinner =
                    cell.eps === selectedEps &&
                    cell.min_samples === selectedMinSamples;
                  return (
                    <td
                      key={`${ms}-${eps}`}
                      title={`ε=${eps}, min=${ms} | F1=${(cell.val_f1 * 100).toFixed(2)}% | P=${(cell.val_precision * 100).toFixed(2)}% | R=${(cell.val_recall * 100).toFixed(2)}% | Core=${cell.n_core_samples}`}
                      className={`text-center font-mono rounded-lg p-2 border transition ${f1CellStyle(
                        cell.val_f1,
                        maxF1
                      )} ${isWinner ? "ring-2 ring-offset-1 ring-amber-400 font-bold" : ""}`}
                    >
                      <div className="text-[11px]">
                        {(cell.val_f1 * 100).toFixed(1)}%
                      </div>
                      <div className="text-[9px] opacity-80">
                        R:{(cell.val_recall * 100).toFixed(0)}%
                      </div>
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </Card>
  );
}
