export const formatCost = (val: number | null | undefined): string => {
  if (val === null || val === undefined) return "--";
  if (val === 0) return "$0.00";
  if (val < 0.1) {
    return `$${val.toFixed(4).replace(/(?:\.0+|(\.\d+?)0+)$/, "$1")}`;
  }
  return `$${val.toFixed(2)}`;
};

// Earlier snapshots rounded sub-cent costs to zero.
export const formatTaskCost = (value: number | null) =>
  value === 0 ? "< $0.01" : value != null && value < 0.0001 ? "< $0.0001" : formatCost(value);
