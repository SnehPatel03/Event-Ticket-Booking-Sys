import { useEffect, useRef, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";

import { apiClient } from "../../api/client";
import { gsap, useGSAP, usePrefersReducedMotion } from "../../lib/gsap";
import { TicketCard } from "./TicketCard";
import { downloadCalendarInvite, downloadTicketPng } from "./ticketExport";

/**
 * Confirmation screen: the canvas dims, an SVG check draws itself, confetti
 * plays, then the ticket slides up and flips into place (GSAP Flip).
 * Data always comes from GET /api/bookings/:bookingId so refresh works.
 */
export function ConfirmedPage() {
  const { bookingId } = useParams<{ bookingId: string }>();
  const navigate = useNavigate();
  const reducedMotion = usePrefersReducedMotion();
  const rootRef = useRef<HTMLDivElement>(null);
  const checkRef = useRef<SVGSVGElement>(null);
  const confettiRef = useRef<HTMLDivElement>(null);
  const [multipleSeatIndex, setMultipleSeatIndex] = useState(0);

  const bookingQuery = useQuery({
    queryKey: ["booking", bookingId],
    queryFn: () => apiClient.bookings.get(bookingId!),
    enabled: !!bookingId,
  });
  const booking = bookingQuery.data ?? null;

  useGSAP(
    () => {
      if (!booking || !rootRef.current) return;
      const checkPath = checkRef.current?.querySelector<SVGPathElement>("path");
      if (reducedMotion) {
        gsap.set(".ticket-reveal", { opacity: 1, y: 0 });
        return;
      }
      const timeline = gsap.timeline();
      if (checkPath) {
        const length = checkPath.getTotalLength();
        gsap.set(checkPath, { strokeDasharray: length, strokeDashoffset: length });
        timeline.to(checkPath, { strokeDashoffset: 0, duration: 0.9, ease: "power2.inOut" });
      }
      timeline.fromTo(
        confettiRef.current?.children ?? [],
        { y: -20, opacity: 1, rotate: 0 },
        {
          y: 320,
          opacity: 0,
          rotate: 360,
          duration: 1.8,
          stagger: 0.02,
          ease: "power1.out",
        },
        "-=0.4",
      );
      timeline.fromTo(
        ".ticket-reveal",
        { y: 90, opacity: 0, rotateX: -28 },
        { y: 0, opacity: 1, rotateX: 0, duration: 0.9, ease: "back.out(1.4)" },
        "-=1.5",
      );
    },
    { dependencies: [booking?.id, reducedMotion] },
  );

  useEffect(() => {
    if (!booking || booking.seats.length < 2) return;
    const interval = setInterval(() => {
      setMultipleSeatIndex((index) => (index + 1) % booking.seats.length);
    }, 3000);
    return () => clearInterval(interval);
  }, [booking]);

  if (bookingQuery.isLoading) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center">
        <div className="h-9 w-9 animate-spin rounded-full border-2 border-teal-400/30 border-t-teal-300" />
      </div>
    );
  }
  if (!booking) {
    return (
      <div className="py-16 text-center text-sm text-slate-400">
        Booking not found. <Link className="text-teal-300 underline" to="/bookings">View my bookings</Link>
      </div>
    );
  }

  return (
    <div ref={rootRef} className="relative mx-auto max-w-3xl px-4 py-10" data-testid="confirmed-page">
      {/* Confetti */}
      {!reducedMotion && (
        <div ref={confettiRef} aria-hidden className="pointer-events-none absolute inset-x-0 top-0 z-30 flex justify-center gap-2 overflow-visible">
          {["#5eead4", "#fbbf24", "#f472b6", "#a78bfa", "#34d399", "#f87171"].map((color, i) => (
            <span
              key={i}
              className="block h-3 w-2 rounded-[2px]"
              style={{ backgroundColor: color, transform: `translateX(${(i - 3) * 26}px)` }}
            />
          ))}
        </div>
      )}

      {/* Check mark */}
      <div className="flex flex-col items-center">
        <svg ref={checkRef} width="88" height="88" viewBox="0 0 88 88" aria-hidden className="text-teal-300">
          <circle cx="44" cy="44" r="40" stroke="currentColor" strokeWidth="3" fill="rgba(45,212,191,0.08)" />
          <path d="M27 45 L39 57 L62 32" stroke="currentColor" strokeWidth="5" fill="none" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
        <h1 className="mt-4 text-2xl font-bold text-slate-100">You're going!</h1>
        <p className="mt-1 text-sm text-slate-400">
          Booking <span className="font-mono font-semibold text-teal-300">{booking.reference}</span> is confirmed.
        </p>
      </div>

      {/* Ticket */}
      <div className="ticket-reveal mt-8 opacity-0" style={{ perspective: "1000px" }}>
        <TicketCard booking={booking} />
      </div>

      {booking.seats.length > 1 && (
        <p className="mt-3 text-center text-xs text-slate-500">
          {booking.seats.length} seats · showing seat {multipleSeatIndex + 1} of {booking.seats.length}
        </p>
      )}

      {/* Actions */}
      <div className="mt-8 grid grid-cols-2 gap-3 sm:grid-cols-4">
        <button
          type="button"
          onClick={() => downloadTicketPng(booking)}
          className="rounded-xl bg-amber-400 px-4 py-2.5 text-sm font-bold text-navy-950 transition-all hover:bg-amber-300 active:scale-[0.98]"
        >
          Download ticket
        </button>
        <button
          type="button"
          onClick={() => downloadCalendarInvite(booking)}
          className="rounded-xl border border-white/15 bg-white/5 px-4 py-2.5 text-sm font-semibold text-slate-200 transition-colors hover:border-teal-300/50 hover:text-teal-300"
        >
          Add to calendar
        </button>
        <button
          type="button"
          onClick={() => navigate("/bookings")}
          className="rounded-xl border border-white/15 bg-white/5 px-4 py-2.5 text-sm font-semibold text-slate-200 transition-colors hover:border-teal-300/50 hover:text-teal-300"
        >
          View my bookings
        </button>
        <button
          type="button"
          onClick={() => navigate("/events")}
          className="rounded-xl border border-white/15 bg-white/5 px-4 py-2.5 text-sm font-semibold text-slate-200 transition-colors hover:border-teal-300/50 hover:text-teal-300"
        >
          Back to events
        </button>
      </div>
    </div>
  );
}
