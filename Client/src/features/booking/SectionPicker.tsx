import { useMemo } from "react";

import { formatCurrency } from "../../lib/format";
import { layoutVenue } from "../../lib/venueGeometry";
import { useBookingViewStore } from "../../store/useBookingViewStore";
import type { EventSummary } from "../events/types";

export interface SectionPickerProps {
  event: EventSummary;
  soldOutSectionIds?: Set<string>;
}

/**
 * Minimap for quick section jumps: a top-down outline (oval for stadiums,
 * arc for auditorium/theatre) with each section placed at its real angle.
 */
export function SectionPicker({ event, soldOutSectionIds = new Set() }: SectionPickerProps) {
  const selectedSectionId = useBookingViewStore((s) => s.selectedSectionId);
  const selectSection = useBookingViewStore((s) => s.selectSection);
  const venueType = event.venueDetails.venueType;

  const placed = useMemo(() => {
    const layout = layoutVenue(venueType, event.sections);
    return [...event.sections]
      .sort((a, b) => a.order - b.order)
      .map((section) => {
        const geometry = layout.sections.get(section.id);
        return { section, geometry };
      })
      .filter((entry) => !!entry.geometry);
  }, [event.sections, venueType]);

  return (
    <div
      className="rounded-brutal border-2 border-ink bg-paper p-3 shadow-brutal"
      data-testid="section-picker"
      aria-label="Section minimap"
    >
      <p className="mb-2 text-[10px] font-semibold uppercase tracking-[0.18em] text-ink/70">
        Jump to a section
      </p>
      <svg viewBox="-52 -52 104 104" className="h-32 w-32" role="group">
        {/* Venue outline */}
        {venueType === "STADIUM" ? (
        <ellipse cx="0" cy="0" rx="30" ry="26" fill="none" stroke="#111111" strokeWidth="2" />
        ) : (
          <path
            d="M -30 22 A 34 34 0 0 1 30 22"
            fill="none"
            stroke="#111111"
            strokeWidth="2"
          />
        )}
        {venueType === "STADIUM" && (
          <rect x="-8" y="-5" width="16" height="10" rx="1.5" fill="#ffd23f" stroke="#111111" strokeWidth="0.8" />
        )}
        {placed.map(({ section, geometry }) => {
          const midRadius = 22 + geometry!.tier * 6;
          const x = midRadius * Math.sin(geometry!.centerAngle);
          const y = -midRadius * Math.cos(geometry!.centerAngle);
          const isSelected = selectedSectionId === section.id;
          const soldOut = soldOutSectionIds.has(section.id);
          return (
            <rect
              key={section.id}
              x={x - 4.5}
              y={y - 3}
              width="9"
              height="6"
              rx="1.5"
              fill={isSelected ? "#ffd23f" : soldOut ? "#8c7770" : "#766c5d"}
              stroke="#111111"
              strokeWidth="0.9"
              className="cursor-pointer transition-opacity hover:opacity-80"
              role="button"
              tabIndex={0}
              aria-label={`${section.name}, from ${formatCurrency(section.priceFrom)}${soldOut ? ", sold out" : ""}`}
              onClick={() => selectSection(section.id)}
              onKeyDown={(e) => {
                if (e.key === "Enter" || e.key === " ") {
                  e.preventDefault();
                  selectSection(section.id);
                }
              }}
            />
          );
        })}
      </svg>
      <div className="mt-1 flex max-h-24 flex-wrap gap-1 overflow-y-auto text-[10px]">
        {placed.map(({ section }) => (
          <button
            key={section.id}
            type="button"
            onClick={() => selectSection(section.id)}
            className={[
              "rounded border px-1.5 py-0.5 font-semibold transition-colors",
              selectedSectionId === section.id
                ? "border-ink bg-primary text-ink"
                : "border-ink/20 bg-surface text-ink hover:border-ink hover:bg-primary/20",
            ].join(" ")}
          >
            {section.name.replace("Section ", "")}
          </button>
        ))}
      </div>
    </div>
  );
}
