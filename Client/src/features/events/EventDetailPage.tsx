import { Suspense, lazy } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";

import { apiClient } from "../../api/client";
import { formatCurrency, formatDateTime } from "../../lib/format";
import { useBookingViewStore } from "../../store/useBookingViewStore";

const VenueCanvas = lazy(() =>
  import("../../three/VenueCanvas").then((module) => ({ default: module.VenueCanvas })),
);

function VenuePoster({ name }: { name: string }) {
  return (
    <div className="flex h-full w-full items-center justify-center bg-gradient-to-br from-navy-900 via-[#0a2033] to-navy-950">
      <div className="flex flex-col items-center gap-3">
        <div className="h-9 w-9 animate-spin rounded-full border-2 border-teal-400/30 border-t-teal-300" />
        <p className="text-xs font-medium tracking-wide text-teal-300">Loading {name}…</p>
      </div>
    </div>
  );
}

/**
 * Event page: a live 3D venue that matches the event (stadium, auditorium or
 * theatre) as an interactive backdrop, with booking details on top.
 */
export function EventDetailPage() {
  const { eventId } = useParams<{ eventId: string }>();
  const navigate = useNavigate();
  const setViewMode = useBookingViewStore((s) => s.setMode);

  const eventQuery = useQuery({
    queryKey: ["event", eventId],
    queryFn: () => apiClient.events.getDetail(eventId!),
    staleTime: 30_000,
  });
  const event = eventQuery.data ?? null;

  if (eventQuery.isLoading) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center">
        <div className="h-9 w-9 animate-spin rounded-full border-2 border-teal-400/30 border-t-teal-300" />
      </div>
    );
  }
  if (!event) {
    return (
      <div className="py-16 text-center text-sm text-slate-400">
        Event not found.{" "}
        <Link className="text-teal-300 underline" to="/events">Back to events</Link>
      </div>
    );
  }

  const priceFrom = Math.min(...event.sections.map((s) => s.priceFrom), event.ticketPrice);

  return (
    <div className="relative">
      {/* 3D backdrop */}
      <div className="absolute inset-0 h-[78vh]">
        <Suspense fallback={<VenuePoster name={event.venueDetails.name} />}>
          <VenueCanvas event={event} mode="backdrop" />
        </Suspense>
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-navy-950 via-navy-950/35 to-navy-950/55" />
      </div>

      {/* Content */}
      <div className="relative mx-auto max-w-5xl px-4 pt-[46vh] pb-14">
        <div className="rounded-3xl border border-white/10 bg-navy-950/80 p-7 shadow-soft-glow backdrop-blur-xl">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div>
              <p className="text-[11px] font-bold uppercase tracking-[0.22em] text-teal-300">
                {event.category} · {event.venueDetails.venueType.toLowerCase()}
              </p>
              <h1 className="mt-2 text-3xl font-black leading-tight text-white">{event.name}</h1>
              <p className="mt-2 text-sm text-slate-300">
                {event.venueDetails.name} · {event.venueDetails.city}
              </p>
              <p className="mt-0.5 text-sm text-slate-400">{formatDateTime(event.dateTime)}</p>
            </div>
            <div className="text-right">
              <p className="text-[10px] font-semibold uppercase tracking-widest text-slate-500">
                {event.seatingMode === "ASSIGNED" ? "Choose your seat in 3D" : "General admission"}
              </p>
              <p className="text-2xl font-bold text-slate-100">
                from {formatCurrency(priceFrom)}
              </p>
              <p className="mt-0.5 text-xs text-teal-300" data-testid="seats-available">
                {event.seatsAvailable.toLocaleString("en-IN")} tickets available
              </p>
            </div>
          </div>

          <div className="mt-6 flex flex-wrap items-center gap-3">
            <button
              type="button"
              data-testid="book-tickets"
              onClick={() => {
                setViewMode("picker");
                navigate(`/events/${event.id}/book`);
              }}
              className="rounded-xl bg-amber-400 px-7 py-3 text-sm font-bold text-navy-950 shadow-soft-glow transition-all hover:bg-amber-300 hover:shadow-lg active:scale-[0.98]"
            >
              Book tickets
            </button>
            <Link
              to="/events"
              className="rounded-xl border border-white/15 bg-white/5 px-5 py-3 text-sm font-semibold text-slate-200 transition-colors hover:border-teal-300/50 hover:text-teal-300"
            >
              All events
            </Link>
            <p className="ml-auto max-w-xs text-right text-[11px] leading-relaxed text-slate-500">
              Explore the venue behind you — drag to orbit the live 3D model of{" "}
              {event.venueDetails.name}.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
