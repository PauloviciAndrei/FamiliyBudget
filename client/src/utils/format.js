export function formatAmount(value) {
  const n = Number(value);
  if (Number.isNaN(n)) return value;
  return n.toFixed(2);
}
