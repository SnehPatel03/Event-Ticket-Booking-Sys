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
    <div className="flex h-full w-full items-center justify-center bg-surface">
      <div className="flex flex-col items-center gap-3">
        <div className="h-9 w-9 animate-spin rounded-full border-2 border-ink/20 border-t-primary" />
        <p className="text-xs font-medium tracking-wide text-ink/80">Loading {name}…</p>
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
      <div className="py-16 text-center text-sm text-ink/70">
        Event not found.{" "}
        <Link className="text-ink/80 underline" to="/events">Back to events</Link>
      </div>
    );
  }

  const priceFrom = Math.min(...event.sections.map((s) => s.priceFrom), event.ticketPrice);

  return (
    <div className="mx-auto max-w-7xl px-4 pb-14 pt-6 sm:px-6">
      {/* Framed venue preview keeps the 3D scene in the same visual system as the page. */}
      <div className="relative h-[clamp(20rem,42vw,34rem)] min-h-[20rem] overflow-hidden rounded-brutal border-[3px] border-ink bg-paper shadow-brutal-card">
        <Suspense fallback={<VenuePoster name={event.venueDetails.name} />}>
          <VenueCanvas event={event} mode="backdrop" />
        </Suspense>
        <div className="pointer-events-none absolute left-5 top-5 border-2 border-ink bg-primary px-3 py-1.5 font-mono text-[10px] font-bold uppercase tracking-[0.16em] text-ink shadow-brutal sm:left-7 sm:top-7">
          Venue preview
        </div>
        {event.venueDetails.venueType === "AUDITORIUM" && (
          <div className="pointer-events-none absolute bottom-4 right-4 border-2 border-ink bg-white px-2.5 py-1.5 font-mono text-[9px] font-bold uppercase tracking-wider text-ink shadow-brutal">
            Drag to rotate
          </div>
        )}
      </div>

      {/* Content */}
      <div className="relative mx-auto -mt-10 max-w-5xl px-2 sm:px-4">
        <div className="rounded-brutal border-[3px] border-ink bg-paper p-7 shadow-brutal">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div>
              <p className="text-[11px] font-bold uppercase tracking-[0.22em] text-ink/80">
                {event.category} · {event.venueDetails.venueType.toLowerCase()}
              </p>
              <h1 className="mt-2 text-3xl font-black leading-tight text-ink">{event.name}</h1>
              <p className="mt-2 text-sm text-ink/75">
                {event.venueDetails.name} · {event.venueDetails.city}
              </p>
              <p className="mt-0.5 text-sm text-ink/70">{formatDateTime(event.dateTime)}</p>
            </div>
            <div className="text-right">
              <p className="text-[10px] font-semibold uppercase tracking-widest text-ink/60">
                {event.seatingMode === "ASSIGNED" ? "Choose your seat in 3D" : "General admission"}
              </p>
              <p className="text-2xl font-bold text-ink">
                from {formatCurrency(priceFrom)}
              </p>
              <p className="mt-0.5 text-xs text-ink/80" data-testid="seats-available">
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
              className="rounded-brutal bg-primary px-7 py-3 text-sm font-bold text-ink shadow-brutal transition-all hover:bg-primary hover:shadow-brutal-hover active:translate-x-1 active:translate-y-1 active:shadow-none"
            >
              Book tickets
            </button>
            <Link
              to="/events"
              className="rounded-brutal border border-ink/25 bg-surface px-5 py-3 text-sm font-semibold text-ink transition-colors hover:border-ink hover:text-ink/80"
            >
              All events
            </Link>
            <p className="ml-auto max-w-xs text-right text-[11px] leading-relaxed text-ink/60">
              Drag the preview to explore the 3D model of{" "}
              {event.venueDetails.name}.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
