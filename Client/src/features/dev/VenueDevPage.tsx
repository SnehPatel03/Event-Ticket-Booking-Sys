import { Suspense, lazy, useState } from "react";
import { useQuery } from "@tanstack/react-query";

import { apiClient } from "../../api/client";
import { useBookingViewStore } from "../../store/useBookingViewStore";

const VenueCanvas = lazy(() =>
  import("../../three/VenueCanvas").then((module) => ({ default: module.VenueCanvas })),
);

/**
 * /dev/venue — preview every scene (stadium, auditorium, theatre) with mock
 * data. Not part of the user journey; a development aid.
 */
export function VenueDevPage() {
  const eventsQuery = useQuery({
    queryKey: ["events", "all"],
    queryFn: () => apiClient.events.list(),
  });
  const events = eventsQuery.data ?? [];
  const [selectedEventId, setSelectedEventId] = useState<string | null>(null);
  const [mode, setMode] = useState<"backdrop" | "picker">("picker");
  const selectSection = useBookingViewStore((s) => s.selectSection);
  const selectedSectionId = useBookingViewStore((s) => s.selectedSectionId);
  const level = useBookingViewStore((s) => s.level);

  const event = events.find((e) => e.id === selectedEventId) ?? events[0] ?? null;

  return (
    <div className="flex h-screen flex-col bg-paper">
      <header className="flex flex-wrap items-center gap-3 border-b border-ink/25 px-4 py-3">
        <h1 className="text-sm font-bold text-ink/80">VenuX scene lab</h1>
        <div className="flex flex-wrap gap-1.5">
          {events.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setSelectedEventId(item.id)}
              className={[
                "rounded-brutal px-2.5 py-1 text-xs font-semibold transition-colors",
                event?.id === item.id
                  ? "bg-primary/15 text-ink/80"
                  : "bg-surface text-ink/70 hover:text-ink/80",
              ].join(" ")}
            >
              {item.venueDetails.venueType} · {item.category}
              {item.seatingMode === "GENERAL_ADMISSION" ? " (GA)" : ""}
            </button>
          ))}
        </div>
        <div className="ml-auto flex items-center gap-2">
          <button
            type="button"
            onClick={() => setMode(mode === "picker" ? "backdrop" : "picker")}
            className="rounded-brutal border border-ink/25 px-3 py-1 text-xs font-semibold text-ink/75 hover:text-ink/80"
          >
            Mode: {mode}
          </button>
          <span className="text-xs text-ink/60">Level: {level}</span>
        </div>
      </header>
      <div className="relative flex-1">
        {event ? (
          <Suspense
            fallback={
              <div className="flex h-full items-center justify-center text-sm text-ink/80">
                Loading scene…
              </div>
            }
          >
            <VenueCanvas
              event={event}
              mode={mode}
              onSelectSection={mode === "picker" ? selectSection : undefined}
            />
          </Suspense>
        ) : (
          <div className="flex h-full items-center justify-center text-sm text-ink/70">
            {eventsQuery.isLoading ? "Loading events…" : "No events found."}
          </div>
        )}
        {event && (
          <div className="absolute bottom-3 left-3 rounded-brutal border border-ink/25 bg-paper/80 px-3 py-2 text-xs text-ink/75 ">
            <p className="font-bold text-ink">{event.name}</p>
            <p>
              {event.venueDetails.venueType} · {event.sections.length} sections
              {selectedSectionId ? ` · selected ${selectedSectionId}` : ""}
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
