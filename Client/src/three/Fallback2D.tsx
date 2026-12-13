import type { ApiSeat } from "../api/client";
import type { VenueSection } from "./types";

export interface Fallback2DProps {
  sections: VenueSection[];
  seats: ApiSeat[];
  selectedSectionId?: string | null;
  selectedSeatIds?: string[];
  onSelectSection?(sectionId: string): void;
  onToggleSeat?(seat: ApiSeat): void;
}

export function Fallback2D({
  sections,
  seats,
  selectedSeatIds = [],
  selectedSectionId,
  onSelectSection,
  onToggleSeat,
}: Fallback2DProps) {
  return (
    <div
      className="flex min-h-[360px] flex-col items-center justify-center gap-5 rounded-3xl border border-white/10 bg-navy-900 p-6"
      role="region"
      aria-label="2D venue map"
    >
      <svg viewBox="0 0 640 340" className="w-full max-w-3xl" role="img" aria-label="Venue section map">
        <ellipse cx="320" cy="180" rx="265" ry="135" fill="#102238" stroke="#2dd4bf" strokeWidth="3" />
        <ellipse cx="320" cy="180" rx="135" ry="58" fill="#147b51" stroke="#4ade80" strokeWidth="2" />
        <text x="320" y="185" fill="white" textAnchor="middle" fontSize="18">
          VENUE FLOOR
        </text>
        {sections.map((section, index) => {
          const angle = (index / Math.max(sections.length, 1)) * Math.PI * 2 - Math.PI / 2;
          const x = 320 + Math.cos(angle) * 198;
          const y = 180 + Math.sin(angle) * 92;
          return (
            <g
              key={section.id}
              role="button"
              tabIndex={0}
              aria-label={`Select section ${section.name}`}
              onClick={() => onSelectSection?.(section.id)}
              onKeyDown={(event) => {
                if (event.key === "Enter" || event.key === " ") onSelectSection?.(section.id);
              }}
              className="cursor-pointer"
            >
              <circle
                cx={x}
                cy={y}
                r="24"
                fill={section.id === selectedSectionId ? "#fbbf24" : "#168d91"}
                stroke="#d9fffa"
                strokeWidth="2"
              />
              <text x={x} y={y + 5} fill="#06111d" textAnchor="middle" fontSize="12" fontWeight="700">
                {section.name.slice(0, 5)}
              </text>
            </g>
          );
        })}
      </svg>
      {seats.length > 0 && (
        <div className="flex max-h-44 flex-wrap justify-center gap-2 overflow-y-auto" aria-label="Seats">
          {seats.map((seat) => (
            <button
              key={seat.eventSeatId}
              type="button"
              disabled={seat.status !== "AVAILABLE" && !seat.heldByMe}
              aria-pressed={selectedSeatIds.includes(seat.eventSeatId)}
              onClick={() => onToggleSeat?.(seat)}
              className={`rounded-md border px-2 py-1 text-xs ${
                selectedSeatIds.includes(seat.eventSeatId)
                  ? "border-amber-300 bg-amber-400 text-navy-950"
                  : "border-teal-300/30 bg-teal-400/10 text-teal-100"
              }`}
            >
              {seat.rowLabel}
              {seat.seatNumber}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
