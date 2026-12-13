import { SEAT_COLORS_CSS } from "../../lib/colors";

const ITEMS: Array<{ label: string; color: string }> = [
  { label: "Available", color: SEAT_COLORS_CSS.available },
  { label: "Selected", color: SEAT_COLORS_CSS.selected },
  { label: "Held by you", color: SEAT_COLORS_CSS.myHold },
  { label: "Held by others", color: SEAT_COLORS_CSS.heldByOther },
  { label: "Sold", color: SEAT_COLORS_CSS.sold },
];

export function Legend() {
  return (
    <div
      className="flex flex-wrap items-center gap-x-4 gap-y-1 rounded-lg border border-white/10 bg-navy-950/70 px-3 py-2 backdrop-blur-md"
      aria-label="Seat colour legend"
      data-testid="legend"
    >
      {ITEMS.map((item) => (
        <span key={item.label} className="flex items-center gap-1.5 text-[11px] text-slate-300">
          <span
            aria-hidden
            className="inline-block h-2.5 w-2.5 rounded-[3px]"
            style={{ backgroundColor: item.color }}
          />
          {item.label}
        </span>
      ))}
    </div>
  );
}
