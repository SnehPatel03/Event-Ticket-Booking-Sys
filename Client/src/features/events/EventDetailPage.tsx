import { useQuery } from "@tanstack/react-query";
import { lazy, Suspense, useEffect, useMemo, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";

import { apiClient } from "../../api/client";
import { inferVenueType } from "../../three/venueSceneRegistry";
import { EventCardSkeleton } from "./EventCardSkeleton";
import type { VenueViewLevel } from "../../three/VenueCanvas";

const VenueCanvas = lazy(() => import("../../three/VenueCanvas").then((module) => ({ default: module.VenueCanvas })));

function formatDate(dateTime: string) {
  return new Intl.DateTimeFormat("en-IN", {
    dateStyle: "full",
    timeStyle: "short",
  }).format(new Date(dateTime));
}

function useStartsIn(dateTime?: string) {
  const [now, setNow] = useState(Date.now());
  useEffect(() => {
    const timer = window.setInterval(() => setNow(Date.now()), 60_000);
    return () => window.clearInterval(timer);
  }, []);
  if (!dateTime) return "";
  const remaining = new Date(dateTime).getTime() - now;
  if (remaining <= 0) return "Event has started";
  const days = Math.floor(remaining / 86_400_000);
  const hours = Math.floor((remaining % 86_400_000) / 3_600_000);
  return `Starts in ${days ? `${days}d ` : ""}${hours}h`;
}

export function EventDetailPage() {
  const { eventId = "" } = useParams();
  const navigate = useNavigate();
  const [selectedSectionId, setSelectedSectionId] = useState<string | null>(null);
  const [viewLevel, setViewLevel] = useState<VenueViewLevel>("OVERVIEW");
  const query = useQuery({
    queryKey: ["event", eventId],
    queryFn: () => apiClient.events.getDetail(eventId),
    enabled: Boolean(eventId),
  });
  const event = query.data;
  const sceneType = useMemo(
    () => inferVenueType(event?.venueDetails?.venueType, event?.category),
    [event?.venueDetails?.venueType, event?.category],
  );
  const startsIn = useStartsIn(event?.dateTime);
  const started = event ? new Date(event.dateTime).getTime() <= Date.now() : false;
  const soldOut = event?.seatsAvailable === 0;

  if (query.isLoading) {
    return <main className="mx-auto max-w-7xl space-y-8 px-4 py-10"><EventCardSkeleton /><div className="h-96 animate-pulse rounded-3xl bg-white/5 motion-reduce:animate-none" /></main>;
  }
  if (query.isError || !event) {
    return <main className="mx-auto max-w-3xl px-4 py-20 text-center"><h1 className="text-3xl font-black text-white">{query.error instanceof Error && "status" in query.error && query.error.status === 404 ? "Event not found" : "Event couldn’t load"}</h1><p className="mt-3 text-slate-300">This event may have moved or is temporarily unavailable.</p><Link className="mt-6 inline-flex rounded-xl bg-amber-400 px-5 py-3 font-bold text-navy-950" to="/events">Back to events</Link></main>;
  }

  const address = [event.venueDetails?.address, event.venueDetails?.city, event.venueDetails?.country].filter(Boolean).join(", ");
  return (
    <main className="mx-auto max-w-7xl space-y-8 px-4 pb-32 pt-8 md:pt-12">
      <div className="grid gap-8 lg:grid-cols-[1fr_auto] lg:items-end">
        <div className="space-y-4">
          <Link to="/events" className="text-sm text-teal-200 hover:text-white">← All events</Link>
          <p className="text-sm font-semibold uppercase tracking-[0.25em] text-teal-300">{event.category} · {event.venue}</p>
          <h1 className="max-w-4xl text-4xl font-black tracking-tight text-white md:text-6xl">{event.name}</h1>
          <div className="flex flex-wrap gap-x-6 gap-y-2 text-slate-300">
            <span>{formatDate(event.dateTime)}</span>
            <span>{startsIn}</span>
          </div>
        </div>
        <div className="rounded-2xl border border-white/10 bg-navy-900/80 px-6 py-4">
          <p className="text-xs uppercase tracking-wider text-slate-400">Tickets from</p>
          <p className="mt-1 text-3xl font-black text-amber-300">{new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 0 }).format(event.ticketPrice)}</p>
        </div>
      </div>

      <Suspense fallback={<div className="h-[60vh] min-h-[420px] animate-pulse rounded-3xl bg-white/5 motion-reduce:animate-none" />}>
        <VenueCanvas mode="backdrop" venueType={sceneType} sections={event.sections ?? []} modelUrl={event.layout?.modelUrl} selectedSectionId={selectedSectionId} onSelectSection={(id) => { setSelectedSectionId(id); setViewLevel("SECTION"); }} viewLevel={viewLevel} className="h-[68vh] min-h-[460px] w-full" />
      </Suspense>
      {viewLevel !== "OVERVIEW" && <button type="button" onClick={() => { setViewLevel("OVERVIEW"); setSelectedSectionId(null); }} className="-mt-5 rounded-lg border border-white/15 px-4 py-2 text-sm text-teal-100 hover:bg-white/5">← Back to venue overview</button>}

      <div className="grid gap-6 lg:grid-cols-[1.3fr_0.7fr]">
        <section className="rounded-3xl border border-white/10 bg-navy-900/60 p-6 md:p-8">
          <h2 className="text-xl font-bold text-white">About this event</h2>
          <p className="mt-4 whitespace-pre-line leading-7 text-slate-300">{event.description || `Join us at ${event.venue} for ${event.name}. Choose your section and make the night yours.`}</p>
          <div className="mt-7 grid gap-4 sm:grid-cols-2">
            <div><p className="text-xs uppercase tracking-wider text-slate-500">Date and time</p><p className="mt-1 text-slate-200">{formatDate(event.dateTime)}</p></div>
            <div><p className="text-xs uppercase tracking-wider text-slate-500">Venue</p><p className="mt-1 text-slate-200">{event.venue}</p></div>
            <div><p className="text-xs uppercase tracking-wider text-slate-500">Seating</p><p className="mt-1 text-slate-200">{event.seatingMode === "ASSIGNED" ? "Choose your seats" : "General admission"}</p></div>
            <div><p className="text-xs uppercase tracking-wider text-slate-500">Availability</p><p className="mt-1 text-slate-200">{started ? "Event started" : soldOut ? "Sold out" : `${event.seatsAvailable} tickets available`}</p></div>
          </div>
        </section>
        <section className="rounded-3xl border border-white/10 bg-navy-900/60 p-6 md:p-8">
          <h2 className="text-xl font-bold text-white">Venue</h2>
          <p className="mt-2 text-slate-300">{event.venueDetails?.name ?? event.venue}</p>
          <p className="mt-1 text-sm text-slate-400">{address || "Venue address available soon"}</p>
          {address && <button type="button" className="mt-4 rounded-lg border border-white/15 px-3 py-2 text-sm text-teal-100 hover:bg-white/5" onClick={() => void navigator.clipboard?.writeText(address)}>Copy address</button>}
          <div className="mt-7 border-t border-white/10 pt-5">
            <h3 className="font-semibold text-white">Sections</h3>
            <ul className="mt-3 space-y-2">
              {event.sections?.length ? event.sections.map((section) => <li key={section.id} className="flex items-center justify-between gap-3 text-sm"><button type="button" onClick={() => { setSelectedSectionId(section.id); setViewLevel("SECTION"); }} className="text-left text-slate-300 hover:text-white">{section.name}</button><span className="text-amber-200">From {new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 0 }).format(section.priceFrom ?? event.ticketPrice)}</span></li>) : <li className="text-sm text-slate-400">Section pricing available during booking.</li>}
            </ul>
          </div>
        </section>
      </div>

      <div className="fixed inset-x-0 bottom-0 z-30 border-t border-white/10 bg-navy-950/90 px-4 py-4 backdrop-blur-xl">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-4">
          <div className="hidden sm:block"><p className="text-sm text-slate-400">{started ? "This event has started" : soldOut ? "No tickets remain" : `${event.seatsAvailable} tickets available`}</p><p className="font-semibold text-white">From ₹{event.ticketPrice}</p></div>
          <button type="button" disabled={started || soldOut} onClick={() => navigate(`/events/${event.id}/book`)} className="ml-auto rounded-xl bg-amber-400 px-6 py-3 font-bold text-navy-950 shadow-[0_0_30px_rgb(251_191_36_/_0.18)] transition hover:bg-amber-300 disabled:cursor-not-allowed disabled:opacity-50">{started ? "Event started" : soldOut ? "Sold out" : "Book tickets"}</button>
        </div>
      </div>
    </main>
  );
}
