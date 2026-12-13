import { useEffect, useState } from "react";
import QRCode from "qrcode";

import { formatCurrency, formatDate, formatTime } from "../../lib/format";
import { TiltedCard } from "../../components/bits/TiltedCard";
import type { Booking } from "../../features/booking/types";

/** Real ticket look: perforated edge, notches, QR, CONFIRMED stamp. */
export function TicketCard({ booking }: { booking: Booking }) {
  const [qrDataUrl, setQrDataUrl] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    // QR content = booking reference.
    QRCode.toDataURL(booking.reference, {
      margin: 1,
      width: 220,
      color: { dark: "#07111f", light: "#f8fafc" },
    }).then((url) => {
      if (!cancelled) setQrDataUrl(url);
    }).catch(() => undefined);
    return () => {
      cancelled = true;
    };
  }, [booking.reference]);

  return (
    <TiltedCard className="mx-auto w-full max-w-2xl" maxTilt={7}>
      <div
        className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-teal-50 to-slate-100 text-navy-950 shadow-2xl"
        data-testid="ticket-card"
      >
        {/* Perforation + notches */}
        <div
          aria-hidden
          className="absolute left-[62%] top-0 z-10 h-full w-0 border-l-2 border-dashed border-navy-950/25"
        />
        <div aria-hidden className="absolute -left-3 top-1/2 z-20 h-7 w-7 -translate-y-1/2 rounded-full bg-navy-950" style={{ left: "calc(62% - 14px)" }} />
        <div aria-hidden className="absolute z-20 h-7 w-7 -translate-y-1/2 rounded-full bg-navy-950" style={{ left: "calc(62% - 14px)", top: "-14px" }} />
        <div aria-hidden className="absolute z-20 h-7 w-7 rounded-full bg-navy-950" style={{ left: "calc(62% - 14px)", bottom: "-14px" }} />

        <div className="flex flex-col sm:flex-row">
          {/* Main part */}
          <div className="flex-1 p-6 pr-8">
            <div className="flex items-center gap-2">
              <span className="rounded-md bg-navy-950 px-2 py-0.5 text-[10px] font-bold uppercase tracking-[0.18em] text-teal-300">
                VenuX
              </span>
              <span className="text-[10px] font-semibold uppercase tracking-[0.18em] text-navy-950/50">
                E-Ticket
              </span>
            </div>
            <h3 className="mt-3 text-xl font-bold leading-tight">{booking.event.name}</h3>
            <p className="mt-1 text-sm text-navy-950/60">
              {booking.venue.name} · {booking.venue.city}
            </p>
            <p className="mt-0.5 text-sm font-semibold text-navy-950/80">
              {formatDate(booking.event.dateTime)} · {formatTime(booking.event.dateTime)}
            </p>

            <div className="mt-4 flex flex-wrap gap-1.5">
              {booking.seats.length > 0 ? (
                booking.seats.map((seat) => (
                  <span
                    key={seat.eventSeatId}
                    className="rounded-lg border border-navy-950/15 bg-white/70 px-2.5 py-1 text-xs font-semibold text-navy-950/80"
                  >
                    {seat.section} · {seat.rowLabel}·{seat.seatNumber}
                  </span>
                ))
              ) : (
                <span className="rounded-lg border border-navy-950/15 bg-white/70 px-2.5 py-1 text-xs font-semibold text-navy-950/80">
                  General admission × {booking.tickets}
                </span>
              )}
            </div>

            <div className="mt-5 flex items-end justify-between">
              <div>
                <p className="text-[10px] font-semibold uppercase tracking-widest text-navy-950/45">
                  Booking reference
                </p>
                <p className="font-mono text-lg font-bold tracking-wider">{booking.reference}</p>
              </div>
              <div className="text-right">
                <p className="text-[10px] font-semibold uppercase tracking-widest text-navy-950/45">
                  Total paid
                </p>
                <p className="text-lg font-bold">{formatCurrency(booking.totalPrice)}</p>
              </div>
            </div>
          </div>

          {/* Stub */}
          <div className="flex w-full shrink-0 flex-col items-center justify-between gap-3 p-6 pl-10 sm:w-[38%]">
            {qrDataUrl ? (
              <img
                src={qrDataUrl}
                alt={`QR code for booking ${booking.reference}`}
                className="h-36 w-36 rounded-lg bg-white p-1.5 shadow-inner"
              />
            ) : (
              <div className="h-36 w-36 animate-pulse rounded-lg bg-navy-950/10" />
            )}
            <div
              className={`-rotate-6 rounded-lg border-2 px-4 py-1.5 text-sm font-black uppercase tracking-[0.2em] ${
                booking.status === "CONFIRMED"
                  ? "border-teal-600 text-teal-700"
                  : "border-rose-500 text-rose-600"
              }`}
              aria-label={`Booking status ${booking.status}`}
            >
              {booking.status === "CONFIRMED" ? "Confirmed" : booking.status}
            </div>
          </div>
        </div>
      </div>
    </TiltedCard>
  );
}
