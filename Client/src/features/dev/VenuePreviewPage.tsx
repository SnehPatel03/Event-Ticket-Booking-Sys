import { lazy, Suspense, useMemo, useState } from "react";

import { getMockEventByVenueType, getMockSeats } from "../../mocks/catalog";
import type { VenueType } from "../../three/venueSceneRegistry";

const VenueCanvas = lazy(() =>
  import("../../three/VenueCanvas").then((module) => ({
    default: module.VenueCanvas,
  })),
);

const venueTypes: VenueType[] = ["STADIUM", "AUDITORIUM", "THEATRE"];

export function VenuePreviewPage() {
  const [venueType, setVenueType] = useState<VenueType>("STADIUM");
  const event = useMemo(() => getMockEventByVenueType(venueType), [venueType]);
  const [selectedSectionId, setSelectedSectionId] = useState(
    event.sections[0]?.id ?? null,
  );
  const seats = selectedSectionId
    ? getMockSeats(selectedSectionId).map((seat) => ({
        ...seat,
        sectionId: selectedSectionId,
        sectionName: event.sections.find((section) => section.id === selectedSectionId)?.name ?? "",
        holdExpiresAt: null,
      }))
    : [];

  return (
    <main className="mx-auto max-w-7xl space-y-6 px-4 py-8">
      <header className="space-y-3">
        <p className="text-xs font-semibold uppercase tracking-[0.28em] text-teal-300">
          Developer tools
        </p>
        <h1 className="text-3xl font-black text-white md:text-4xl">
          Venue scene preview
        </h1>
        <p className="max-w-2xl text-slate-400">
          Switch venue types against mock API data. This page is for scene
          lighting, cameras and section layout — not bookings.
        </p>
      </header>

      <div className="flex flex-wrap gap-2" role="tablist" aria-label="Venue type">
        {venueTypes.map((type) => (
          <button
            key={type}
            type="button"
            role="tab"
            aria-selected={venueType === type}
            onClick={() => {
              const next = getMockEventByVenueType(type);
              setVenueType(type);
              setSelectedSectionId(next.sections[0]?.id ?? null);
            }}
            className={`rounded-full border px-4 py-2 text-sm ${
              venueType === type
                ? "border-amber-300 bg-amber-400 text-navy-950"
                : "border-white/15 text-slate-200"
            }`}
          >
            {type === "THEATRE" ? "Theatre" : type === "AUDITORIUM" ? "Auditorium" : "Stadium"}
          </button>
        ))}
      </div>

      <div className="rounded-2xl border border-white/10 bg-navy-900/70 px-4 py-3 text-sm text-slate-300">
        <span className="font-semibold text-white">{event.name}</span>
        <span className="mx-2 text-slate-500">·</span>
        {event.venueDetails.name}, {event.venueDetails.city}
        <span className="mx-2 text-slate-500">·</span>
        {event.sections.length} sections
      </div>

      <Suspense
        fallback={
          <div className="h-[64vh] min-h-[420px] animate-pulse rounded-3xl bg-white/5 motion-reduce:animate-none" />
        }
      >
        <VenueCanvas
          venueType={venueType}
          sections={event.sections}
          selectedSectionId={selectedSectionId}
          onSelectSection={setSelectedSectionId}
          seats={seats}
          className="h-[64vh] min-h-[460px] w-full"
        />
      </Suspense>
    </main>
  );
}
