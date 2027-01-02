export function formatInteger(value: number): string {
  return String(Math.round(value));
}

export function formatScore(value: number): string {
  return Number.isInteger(value) ? String(value) : value.toFixed(1).replace(/\.0$/, "");
}

export function formatPercent(value: number): string {
  return `${Math.round(value)}%`;
}
