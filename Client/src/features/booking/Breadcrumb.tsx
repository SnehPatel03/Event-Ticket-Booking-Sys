import { useBookingViewStore } from "../../store/useBookingViewStore";
import type { EventSummary } from "../events/types";
import type { Seat } from "./types";

export interface BreadcrumbProps {
  event: EventSummary;
  /** Seats of the open section, for the Row · Seat crumb in seat view. */
  focusedSeat: Seat | null;
}

/** Venue > Section 128 > Row A · Seat 12 — clickable at every level. */
export function Breadcrumb({ event, focusedSeat }: BreadcrumbProps) {
  const level = useBookingViewStore((s) => s.level);
  const selectedSectionId = useBookingViewStore((s) => s.selectedSectionId);
  const goBack = useBookingViewStore((s) => s.goBack);
  const section = event.sections.find((s) => s.id === selectedSectionId) ?? null;

  return (
    <nav aria-label="Venue navigation" className="flex items-center gap-1.5 text-xs" data-testid="breadcrumb">
      <button
        type="button"
        onClick={() => {
          if (level !== "OVERVIEW") {
            useBookingViewStore.getState().reset();
          }
        }}
        className={[
          "rounded px-1.5 py-0.5 font-medium transition-colors",
          level === "OVERVIEW" ? "text-teal-300" : "text-slate-400 hover:text-teal-300",
        ].join(" ")}
      >
        {event.venueDetails.name}
      </button>
      {section && (
        <>
          <Chevron />
          <button
            type="button"
            onClick={() => {
              if (level === "SEAT") goBack();
            }}
            className={[
              "rounded px-1.5 py-0.5 font-medium transition-colors",
              level === "SECTION" ? "text-teal-300" : level === "SEAT" ? "text-slate-400 hover:text-teal-300" : "text-slate-500",
            ].join(" ")}
          >
            {section.name}
          </button>
        </>
      )}
      {level === "SEAT" && focusedSeat && (
        <>
          <Chevron />
          <span className="px-1.5 py-0.5 font-medium text-amber-300">
            Row {focusedSeat.rowLabel} · Seat {focusedSeat.seatNumber}
          </span>
        </>
      )}
    </nav>
  );
}

function Chevron() {
  return (
    <svg aria-hidden width="12" height="12" viewBox="0 0 16 16" className="text-slate-600">
      <path d="M6 3l5 5-5 5" stroke="currentColor" strokeWidth="2" fill="none" strokeLinecap="round" />
    </svg>
  );
}
