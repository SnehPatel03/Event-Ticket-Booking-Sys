import { useCallback, useEffect, useMemo, useRef, useState } from "react";

import { MAX_TICKETS_PER_BOOKING } from "../../../lib/constants";
import { formatCurrency } from "../../../lib/format";
import { hasWebGlSupport } from "../../../lib/webgl";
import { useToast } from "../../../app/Providers";
import type { EventSummary } from "../../events/types";
import type { Seat } from "../types";
import { useEventSeats, useSeatDetail } from "../useEventSeats";
import { useSeatSelection, navigateSeats } from "../../../three/hooks/useSeatSelection";
import { useBookingViewStore } from "../../../store/useBookingViewStore";
import { useBookingWizardStore } from "../../../store/useBookingWizardStore";
import { VenueCanvas } from "../../../three/VenueCanvas";
import { SeatInstances } from "../../../three/SeatInstances";
import { SeatTooltip } from "../../../three/SeatTooltip";
import { RowLabels } from "../../../three/RowLabels";
import { Fallback2D } from "../../../three/Fallback2D";
import { Breadcrumb } from "../Breadcrumb";
import { Legend } from "../Legend";
import { SectionPicker } from "../SectionPicker";
import { SelectionBar } from "../SelectionBar";
import { useEventSocket } from "../useEventSocket";

export interface SeatStepProps {
  event: EventSummary;
  onContinue(): void;
}

export function SeatStep({ event, onContinue }: SeatStepProps) {
  const { showToast } = useToast();
  const level = useBookingViewStore((s) => s.level);
  const selectedSectionId = useBookingViewStore((s) => s.selectedSectionId);
  const hoveredSeatId = useBookingViewStore((s) => s.hoveredSeatId);
  const focusedSeatId = useBookingViewStore((s) => s.focusedSeatId);
  const selectSection = useBookingViewStore((s) => s.selectSection);
  const hoverSeat = useBookingViewStore((s) => s.hoverSeat);
  const focusSeat = useBookingViewStore((s) => s.focusSeat);
  const goBack = useBookingViewStore((s) => s.goBack);

  const quantity = useBookingWizardStore((s) => s.details.quantity);
  const wizardSeatIds = useBookingWizardStore((s) => s.selectedSeatIds);
  const setSelectedSeatIds = useBookingWizardStore((s) => s.setSelectedSeatIds);

  const [keyboardFocusId, setKeyboardFocusId] = useState<string | null>(null);
  const [blockedSeat, setBlockedSeat] = useState<{ seatId: string; at: number } | null>(null);
  const [viewMode, setViewMode] = useState<"3D" | "2D">(() =>
    hasWebGlSupport() ? "3D" : "2D",
  );
  const use2D = viewMode === "2D";
  const containerRef = useRef<HTMLDivElement>(null);
  const restoredRef = useRef(false);

  const { connected } = useEventSocket(event.id);
  const seatsQuery = useEventSeats(event.id, selectedSectionId);
  const seats = useMemo(() => seatsQuery.data ?? [], [seatsQuery.data]);

  const selection = useSeatSelection({
    seats,
    quantity,
    initialIds: [],
    onChange: setSelectedSeatIds,
  });

  // Restore a persisted selection once seats for the open section arrive.
  useEffect(() => {
    if (!restoredRef.current && seats.length > 0 && wizardSeatIds.length > 0) {
      restoredRef.current = true;
      selection.restore(wizardSeatIds);
    }
  }, [seats, wizardSeatIds, selection]);

  const section = event.sections.find((s) => s.id === selectedSectionId) ?? null;

  const hoveredSeat = useMemo(
    () => seats.find((s) => s.eventSeatId === hoveredSeatId) ?? null,
    [seats, hoveredSeatId],
  );
  const focusedSeatBase = useMemo(
    () => seats.find((s) => s.eventSeatId === focusedSeatId) ?? null,
    [seats, focusedSeatId],
  );
  const seatDetailQuery = useSeatDetail(
    event.id,
    focusedSeatId && focusedSeatBase && !focusedSeatBase.viewMetadata ? focusedSeatId : null,
  );
  const focusedSeat = focusedSeatBase?.viewMetadata
    ? focusedSeatBase
    : (seatDetailQuery.data ?? focusedSeatBase);

  const selectedSeats = useMemo(
    () => seats.filter((s) => selection.selectedIds.includes(s.eventSeatId)),
    [seats, selection.selectedIds],
  );

  const capMessage =
    selection.remaining === 0 && quantity < MAX_TICKETS_PER_BOOKING
      ? `You chose ${quantity} ${quantity === 1 ? "ticket" : "tickets"} in step 1 — pick exactly that many.`
      : `You can select up to ${MAX_TICKETS_PER_BOOKING} seats per booking.`;

  // Third enforcement point of the cap: the seat-click handler.
  const handleSeatSelect = useCallback(
    (seat: Seat) => {
      const result = selection.toggle(seat);
      if (!result.ok) {
        if (result.reason === "CAP_REACHED") {
          setBlockedSeat({ seatId: seat.eventSeatId, at: performance.now() });
          showToast(capMessage);
        }
        return;
      }
    },
    [selection, showToast, capMessage],
  );

  const handleSeatDoubleClick = useCallback(
    (seat: Seat) => {
      if (seat.status !== "SOLD") focusSeat(seat.eventSeatId);
    },
    [focusSeat],
  );

  // Keyboard navigation: arrows move focus, Enter selects, Escape goes up a level.
  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (level === "OVERVIEW") {
        if (event.key === "Escape") goBack();
        return;
      }
      const arrows: Record<string, "left" | "right" | "up" | "down"> = {
        ArrowLeft: "left",
        ArrowRight: "right",
        ArrowUp: "up",
        ArrowDown: "down",
      };
      if (event.key === "Escape") {
        event.preventDefault();
        goBack();
        return;
      }
      if (event.key === "Enter" && keyboardFocusId) {
        event.preventDefault();
        const seat = seats.find((s) => s.eventSeatId === keyboardFocusId);
        if (seat) handleSeatSelect(seat);
        return;
      }
      const direction = arrows[event.key];
      if (!direction) return;
      event.preventDefault();
      const next = navigateSeats(seats, keyboardFocusId ?? hoveredSeatId, direction);
      if (next) setKeyboardFocusId(next);
    };
    container.addEventListener("keydown", onKeyDown);
    return () => container.removeEventListener("keydown", onKeyDown);
  }, [level, keyboardFocusId, hoveredSeatId, seats, goBack, handleSeatSelect]);

  // Focus the container so keyboard selection works without a click first.
  useEffect(() => {
    if (level === "SECTION") containerRef.current?.focus();
  }, [level]);

  const soldOutSectionIds = useMemo(() => {
    // Sections whose cached seat lists have nothing available show as sold out.
    const ids = new Set<string>();
    // Derived from the current query cache would need the client; the selected
    // section is the common case:
    if (section && seats.length > 0 && seats.every((s) => s.status !== "AVAILABLE")) {
      ids.add(section.id);
    }
    return ids;
  }, [section, seats]);

  return (
    <div className="space-y-3">
      <div
        ref={containerRef}
        tabIndex={0}
        role="application"
        aria-label={`${viewMode} seat picker. Use arrow keys to move between seats, Enter to select, Escape to go back.`}
        data-view-mode={viewMode.toLowerCase()}
        className="relative h-[68vh] min-h-[460px] overflow-hidden rounded-brutal border border-ink/25 outline-none focus-visible:ring-2 focus-visible:ring-teal-300/60"
      >
        {use2D ? (
          section && seatsQuery.isLoading ? (
            <div className="flex h-full items-center justify-center text-sm font-semibold text-ink/70">
              Loading seats…
            </div>
          ) : section && seatsQuery.isError ? (
            <div className="flex h-full flex-col items-center justify-center gap-3 p-6 text-center">
              <p className="text-sm font-semibold text-ink">Could not load this section’s seat map.</p>
              <button
                type="button"
                onClick={() => void seatsQuery.refetch()}
                className="rounded-brutal border-2 border-ink bg-surface px-3 py-1.5 text-sm font-bold shadow-brutal"
              >
                Try again
              </button>
            </div>
          ) : section && seats.length > 0 ? (
            <Fallback2D
              sectionName={section.name}
              seats={seats}
              selectedIds={selection.selectedIds}
              onToggleSeat={(seat) => handleSeatSelect(seat)}
            />
          ) : (
            <div className="flex h-full items-center justify-center text-sm text-ink/70">
              {level === "OVERVIEW"
                ? "Pick a section to see its 2D seat map."
                : "No seats are available in this section."}
            </div>
          )
        ) : (
          <VenueCanvas
            event={event}
            mode="picker"
            focusedSeat={focusedSeat}
            onSelectSection={(sectionId) => {
              restoredRef.current = false;
              setKeyboardFocusId(null);
              selectSection(sectionId);
            }}
          >
            {level === "SECTION" && seats.length > 0 && (
              <SeatInstances
                seats={seats}
                selectedIds={selection.selectedIds}
                hoveredId={hoveredSeatId}
                keyboardFocusId={keyboardFocusId}
                revealKey={selectedSectionId ?? "section"}
                blockedSeat={blockedSeat}
                onHover={hoverSeat}
                onSelect={handleSeatSelect}
                onDoubleClick={handleSeatDoubleClick}
              />
            )}
            {level === "SECTION" && seats.length > 0 && <RowLabels seats={seats} />}
            {hoveredSeat && level === "SECTION" && (
              <SeatTooltip
                seat={hoveredSeat}
                selected={selection.isSelected(hoveredSeat.eventSeatId)}
                limitReached={selection.remaining === 0}
              />
            )}
          </VenueCanvas>
        )}
        {!use2D && event.venueDetails.venueType === "AUDITORIUM" && level === "OVERVIEW" && (
          <div className="pointer-events-none absolute bottom-3 right-3 border-2 border-ink bg-white px-2 py-1 font-mono text-[9px] font-bold uppercase tracking-wider text-ink shadow-brutal">
            Drag to rotate
          </div>
        )}

        {/* Top-left: breadcrumb + back */}
        <div className="pointer-events-auto absolute left-3 top-3 flex items-center gap-3 rounded-brutal border border-ink/25 bg-paper/70 px-3 py-1.5 ">
          <button
            type="button"
            onClick={goBack}
            disabled={level === "OVERVIEW"}
            className="text-xs font-semibold text-ink/75 transition-colors hover:text-ink/80 disabled:opacity-40"
          >
            ← Back
          </button>
          <Breadcrumb event={event} focusedSeat={focusedSeat} />
        </div>

        {/* Top-right: legend, live badge, 2D toggle */}
        <div className="absolute right-3 top-3 flex items-center gap-2">
          <span
            className={`flex items-center gap-1.5 rounded-brutal border px-2.5 py-1.5 text-[11px] font-semibold  ${
              connected
                ? "border-ink/25 bg-primary/10 text-ink/80"
                : "border-ink/25 bg-paper/70 text-ink/70"
            }`}
            title={connected ? "Realtime updates active" : "Connecting…"}
          >
            <span aria-hidden className={`h-1.5 w-1.5 rounded-full ${connected ? "animate-pulse bg-teal-300" : "bg-slate-500"}`} />
            Live
          </span>
          <button
            type="button"
            onClick={() => setViewMode((mode) => mode === "2D" ? "3D" : "2D")}
            className="rounded-brutal border border-ink/25 bg-paper/70 px-2.5 py-1.5 text-[11px] font-semibold text-ink/75  transition-colors hover:text-ink/80"
          >
            {use2D ? "3D view" : "2D map"}
          </button>
          {level !== "OVERVIEW" && <Legend />}
        </div>

        {/* Right: minimap */}
        {use2D && level === "OVERVIEW" && (
          <div className="absolute bottom-20 right-2 md:bottom-28 md:right-3">
            <SectionPicker event={event} soldOutSectionIds={soldOutSectionIds} />
          </div>
        )}

        {/* Hint line */}
        {level === "OVERVIEW" && (
          <div className="pointer-events-none absolute bottom-4 left-1/2 -translate-x-1/2 rounded-full border border-ink/25 bg-paper/70 px-4 py-1.5 text-xs text-ink/75 ">
            Click a glowing section to zoom in · double-click empty space to reset
          </div>
        )}
        {level === "SECTION" && (
          <div className="pointer-events-none absolute bottom-4 left-1/2 -translate-x-1/2 rounded-full border border-ink/25 bg-paper/70 px-4 py-1.5 text-xs text-ink/75 ">
            Click to select · double-click a seat to preview its view · arrows + Enter work too
          </div>
        )}

        {/* Seats loading */}
        {level === "SECTION" && seatsQuery.isLoading && (
          <div className="absolute inset-0 z-10 flex items-center justify-center bg-paper/60 ">
            <div className="flex flex-col items-center gap-3">
              <div className="h-8 w-8 animate-spin rounded-full border-2 border-teal-400/30 border-t-teal-300" />
              <p className="text-xs text-ink/80">Loading seats…</p>
            </div>
          </div>
        )}

        {/* First-person seat view controls */}
        {level === "SEAT" && focusedSeat && (
          <div className="pointer-events-auto absolute bottom-6 left-1/2 w-[min(92%,540px)] -translate-x-1/2 rounded-brutal border border-ink/25 bg-paper/85 p-4 shadow-brutal ">
            <div className="flex flex-wrap items-center gap-4">
              <div>
                <p className="text-xs uppercase tracking-widest text-ink/70">
                  View from {section?.name}
                </p>
                <p className="text-lg font-bold text-ink">
                  Row {focusedSeat.rowLabel} · Seat {focusedSeat.seatNumber}
                </p>
                <p className="text-sm text-ink/80">{formatCurrency(focusedSeat.price)}</p>
              </div>
              <div className="ml-auto flex items-center gap-2">
                {focusedSeat.status === "AVAILABLE" && !selection.isSelected(focusedSeat.eventSeatId) && (
                  <button
                    type="button"
                    onClick={() => handleSeatSelect(focusedSeat)}
                    className="rounded-brutal bg-primary px-4 py-2 text-sm font-bold text-ink transition-all hover:bg-primary active:translate-x-1 active:translate-y-1 active:shadow-none"
                  >
                    Select this seat
                  </button>
                )}
                {selection.isSelected(focusedSeat.eventSeatId) && (
                  <span className="rounded-brutal border border-ink/25 bg-primary/10 px-4 py-2 text-sm font-bold text-ink/80">
                    In your selection
                  </span>
                )}
                <button
                  type="button"
                  onClick={goBack}
                  className="rounded-brutal border border-ink/25 bg-surface px-4 py-2 text-sm font-semibold text-ink transition-colors hover:border-ink hover:text-ink/80"
                >
                  Exit view
                </button>
              </div>
            </div>
            <p className="mt-2 text-[11px] text-ink/60">Drag to look around · Escape to exit</p>
          </div>
        )}

        {/* View-from-seat launcher in SECTION level */}
        {level === "SECTION" && (keyboardFocusId || hoveredSeatId) && (
          <button
            type="button"
            onClick={() => {
              const seatId = keyboardFocusId ?? hoveredSeatId;
              const seat = seats.find((s) => s.eventSeatId === seatId);
              if (seat && seat.status !== "SOLD") focusSeat(seat.eventSeatId);
            }}
            className="absolute bottom-28 left-3 rounded-brutal border border-ink/25 bg-paper/80 px-3 py-2 text-xs font-semibold text-ink/80  transition-colors hover:bg-primary/10"
          >
            View from seat
          </button>
        )}
      </div>

      {/* Bottom bar */}
      {level !== "OVERVIEW" || selection.selectedIds.length > 0 ? (
        <SelectionBar
          event={event}
          sectionName={section?.name ?? null}
          selectedSeats={selectedSeats}
          requiredQuantity={event.seatingMode === "ASSIGNED" ? quantity : null}
          onRemoveSeat={(seatId) => selection.remove(seatId)}
          onContinue={onContinue}
        />
      ) : (
        <div className="rounded-brutal border border-ink/25 bg-surface/60 p-4 text-sm text-ink/70">
          Pick a section on the map, then choose your seats. The bar at the bottom
          appears once you start selecting.
        </div>
      )}
    </div>
  );
}

/** General admission: no seat picking — venue overview with section prices. */
export function GAOverviewStep({ event, onContinue }: SeatStepProps) {
  const [highlightedSectionId, setHighlightedSectionId] = useState<string | null>(null);
  const quantity = useBookingWizardStore((s) => s.details.quantity);
  const highlighted = event.sections.find((s) => s.id === highlightedSectionId) ?? null;

  return (
    <div className="grid gap-4 lg:grid-cols-[1fr_320px]">
      <div className="relative h-[52vh] min-h-[380px] overflow-hidden rounded-brutal border border-ink/25">
        <VenueCanvas
          event={event}
          mode="picker"
          onSelectSection={setHighlightedSectionId}
        />
        <div className="pointer-events-none absolute bottom-3 left-3 border-2 border-ink bg-primary px-2.5 py-1.5 font-mono text-[9px] font-bold uppercase tracking-wider text-ink shadow-brutal">
          General admission · First come, first served
        </div>
        <div className="pointer-events-none absolute bottom-3 right-3 border-2 border-ink bg-white px-2.5 py-1.5 font-mono text-[9px] font-bold uppercase tracking-wider text-ink shadow-brutal">
          Drag to rotate
        </div>
      </div>
      <div className="space-y-3">
        <div className="rounded-brutal border border-ink/25 bg-surface/60 p-4">
          <h3 className="text-sm font-bold text-ink">Section prices</h3>
          <ul className="mt-2 space-y-1.5">
            {[...event.sections]
              .sort((a, b) => a.priceFrom - b.priceFrom)
              .map((section) => (
                <li key={section.id}>
                  <button
                    type="button"
                    onClick={() => setHighlightedSectionId(section.id)}
                    className={[
                      "flex w-full items-center justify-between rounded-brutal px-3 py-2 text-sm transition-colors",
                      highlightedSectionId === section.id
                        ? "bg-primary/10 text-ink"
                        : "bg-surface text-ink/75 hover:bg-primary/10 hover:text-ink/80",
                    ].join(" ")}
                  >
                    <span>{section.name}</span>
                    <span className="font-semibold">from {formatCurrency(section.priceFrom)}</span>
                  </button>
                </li>
              ))}
          </ul>
        </div>
        <div className="rounded-brutal border border-ink/25 bg-primary/5 p-4">
          <p className="text-xs uppercase tracking-widest text-ink/80">Summary</p>
          <p className="mt-1 text-sm text-ink/75">
            {quantity} × {formatCurrency(highlighted?.priceFrom ?? event.ticketPrice)} general admission
            {highlighted ? ` · ${highlighted.name} area` : ""}
          </p>
          <button
            type="button"
            onClick={onContinue}
            className="mt-4 w-full rounded-brutal bg-primary px-4 py-3 text-sm font-bold text-ink shadow-brutal transition-all hover:bg-primary active:translate-x-1 active:translate-y-1 active:shadow-none"
          >
            Continue to review
          </button>
        </div>
      </div>
    </div>
  );
}
