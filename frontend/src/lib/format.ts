// Responsabilidad: Funciones puras de formateo numérico para porcentajes, montos y métricas.

export function formatPct(value: number | undefined | null, decimals = 2): string {
  if (value === undefined || value === null || Number.isNaN(value)) return "0.00%";
  return `${(value * 100).toFixed(decimals)}%`;
}

export function formatDecimal(value: number | undefined | null, decimals = 4): string {
  if (value === undefined || value === null || Number.isNaN(value)) return "0";
  return value.toFixed(decimals);
}

export function formatInteger(value: number | undefined | null): string {
  if (value === undefined || value === null || Number.isNaN(value)) return "0";
  return Math.round(value).toLocaleString("en-US");
}

export function formatCurrency(value: number | undefined | null): string {
  if (value === undefined || value === null || Number.isNaN(value)) return "$0.00";
  return `$${Number(value).toFixed(2)}`;
}
