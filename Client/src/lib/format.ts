const inrFormatter = new Intl.NumberFormat("en-IN", {
  style: "currency",
  currency: "INR",
  maximumFractionDigits: 0,
});

export function formatCurrency(value: number): string {
  return inrFormatter.format(value);
}

export function formatDate(iso: string): string {
  return new Intl.DateTimeFormat("en-IN", {
    weekday: "short",
    day: "numeric",
    month: "short",
    year: "numeric",
  }).format(new Date(iso));
}

export function formatTime(iso: string): string {
  return new Intl.DateTimeFormat("en-IN", {
    hour: "2-digit",
    minute: "2-digit",
  }).format(new Date(iso));
}

export function formatDateTime(iso: string): string {
  return `${formatDate(iso)} · ${formatTime(iso)}`;
}

/** ms → "mm:ss", clamped at zero. */
export function formatCountdown(remainingMs: number): string {
  const totalSeconds = Math.max(0, Math.ceil(remainingMs / 1000));
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;
  return `${String(minutes).padStart(2, "0")}:${String(seconds).padStart(2, "0")}`;
}

/** Remaining hold time in ms given a server expiry, a clock offset and "now". */
export function computeRemainingMs(
  expiresAt: string | number,
  serverOffsetMs: number,
  nowMs: number = Date.now(),
): number {
  const expiry = typeof expiresAt === "number" ? expiresAt : Date.parse(expiresAt);
  const serverNow = nowMs + serverOffsetMs;
  return expiry - serverNow;
}

/** .ics content for a calendar invite. */
export function buildIcsCalendarFile(options: {
  title: string;
  description: string;
  location: string;
  startIso: string;
  durationMinutes?: number;
}): string {
  const toIcsStamp = (iso: string) => new Date(iso).toISOString().replace(/[-:]/g, "").replace(/\.\d{3}/, "");
  const start = toIcsStamp(options.startIso);
  const end = toIcsStamp(
    new Date(
      new Date(options.startIso).getTime() + (options.durationMinutes ?? 180) * 60_000,
    ).toISOString(),
  );
  const escape = (text: string) => text.replace(/([,;\\])/g, "\\$1").replace(/\n/g, "\\n");
  return [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//VenuX//Ticket//EN",
    "BEGIN:VEVENT",
    `UID:${Math.floor(Date.now() / 1000)}@venux`,
    `DTSTAMP:${toIcsStamp(new Date().toISOString())}`,
    `DTSTART:${start}`,
    `DTEND:${end}`,
    `SUMMARY:${escape(options.title)}`,
    `DESCRIPTION:${escape(options.description)}`,
    `LOCATION:${escape(options.location)}`,
    "END:VEVENT",
    "END:VCALENDAR",
  ].join("\r\n");
}
