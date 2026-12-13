export function formatMoney(value: number) {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(value);
}

export function formatHoldClock(remainingMs: number) {
  const clamped = Math.max(remainingMs, 0);
  const minutes = String(Math.floor(clamped / 60_000)).padStart(2, "0");
  const seconds = String(Math.floor((clamped % 60_000) / 1000)).padStart(2, "0");
  return `${minutes}:${seconds}`;
}
