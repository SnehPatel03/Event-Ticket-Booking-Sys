import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";

import { apiClient } from "../../api/client";
import { gsap, useGSAP, usePrefersReducedMotion } from "../../lib/gsap";
import { useToast } from "../../app/Providers";
import { useBookingViewStore } from "../../store/useBookingViewStore";
import { useBookingWizardStore, type WizardStep } from "../../store/useBookingWizardStore";
import { useEventSeats } from "./useEventSeats";
import { useHold, useHoldExpiry } from "./useHold";
import { registerSocketToast, useEventSocket } from "./useEventSocket";
import { HoldCountdown } from "./HoldCountdown";
import { DetailsStep } from "./steps/DetailsStep";
import { SeatStep, GAOverviewStep } from "./steps/SeatStep";
import { ReviewStep } from "./steps/ReviewStep";
import { ConfirmStep } from "./steps/ConfirmStep";

const STEP_LABELS: Record<WizardStep, string> = {
  DETAILS: "Details",
  SEATS: "Seats",
  REVIEW: "Review",
  CONFIRM: "Confirm",
};

const STEP_ORDER: WizardStep[] = ["DETAILS", "SEATS", "REVIEW", "CONFIRM"];

export function BookingWizard() {
  const { eventId: routeEventId } = useParams<{ eventId: string }>();
  const eventId = routeEventId!;
  const navigate = useNavigate();
  const { showToast } = useToast();
  const step = useBookingWizardStore((s) => s.step);
  const setStep = useBookingWizardStore((s) => s.setStep);
  const start = useBookingWizardStore((s) => s.start);
  const hold = useBookingWizardStore((s) => s.hold);
  const setHold = useBookingWizardStore((s) => s.setHold);
  const clearSelection = useBookingWizardStore((s) => s.setSelectedSeatIds);
  const resetWizard = useBookingWizardStore((s) => s.reset);
  const reducedMotion = usePrefersReducedMotion();
  const setViewMode = useBookingViewStore((s) => s.setMode);
  const resetView = useBookingViewStore((s) => s.reset);

  const [holdExpiredOpen, setHoldExpiredOpen] = useState(false);
  const completedRef = useRef(false);

  const eventQuery = useQuery({
    queryKey: ["event", eventId],
    queryFn: () => apiClient.events.getDetail(eventId),
    staleTime: 30_000,
  });
  const event = eventQuery.data ?? null;
  const assigned = event?.seatingMode === "ASSIGNED";

  const { cancelHold } = useHold(eventId);
  const { connected } = useEventSocket(eventId);
  const selectedSectionId = useBookingViewStore((s) => s.selectedSectionId);
  const seatsQuery = useEventSeats(eventId, selectedSectionId);

  useEffect(() => {
    start(eventId);
    setViewMode("picker");
    resetView();
    registerSocketToast(showToast);
    return () => {
      setViewMode("backdrop");
      resetView();
    };
  }, [eventId, start, setViewMode, resetView, showToast]);

  // Leaving the wizard releases the hold — unless we just booked successfully.
  useEffect(() => {
    return () => {
      if (!completedRef.current && useBookingWizardStore.getState().hold) {
        apiClient.holds.cancel(eventId).catch(() => undefined);
      }
    };
  }, [eventId]);

  const handleHoldExpired = useCallback(() => {
    setHoldExpiredOpen(true);
    setHold(null);
    clearSelection([]);
    useBookingViewStore.getState().reset();
  }, [setHold, clearSelection]);

  useHoldExpiry(hold?.expiresAt, handleHoldExpired);

  const visibleSteps = useMemo<WizardStep[]>(
    () => (assigned ? STEP_ORDER : ["DETAILS", "SEATS", "REVIEW", "CONFIRM"]),
    [assigned],
  );
  const progress = ((visibleSteps.indexOf(step) + 1) / visibleSteps.length) * 100;

  // GSAP-animated progress bar.
  const barRef = useRef<HTMLDivElement>(null);
  useGSAP(
    () => {
      if (!barRef.current) return;
      if (reducedMotion) {
        gsap.set(barRef.current, { width: `${progress}%` });
      } else {
        gsap.to(barRef.current, { width: `${progress}%`, duration: 0.7, ease: "power3.out" });
      }
    },
    { dependencies: [progress, reducedMotion] },
  );

  if (eventQuery.isLoading) {
    return (
      <div className="flex min-h-[50vh] items-center justify-center">
        <div className="h-9 w-9 animate-spin rounded-full border-2 border-teal-400/30 border-t-teal-300" />
      </div>
    );
  }
  if (!event) {
    return (
      <div className="py-16 text-center text-sm text-slate-400">
        Event not found. <button type="button" className="text-teal-300 underline" onClick={() => navigate("/events")}>Back to events</button>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-6xl px-4 py-6" data-testid="booking-wizard">
      {/* Header: steps + hold countdown + live badge */}
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-slate-100">{event.name}</h1>
          <p className="text-xs text-slate-400">
            {event.venueDetails.name} · {assigned ? "Assigned seating" : "General admission"}
          </p>
        </div>
        <div className="flex items-center gap-3">
          {step === "REVIEW" || step === "CONFIRM" ? (
            hold ? <HoldCountdown expiresAt={hold.expiresAt} /> : null
          ) : null}
          <span
            className={`flex items-center gap-1.5 rounded-lg border px-2.5 py-1 text-[11px] font-semibold ${
              connected
                ? "border-teal-300/30 bg-teal-400/10 text-teal-300"
                : "border-white/10 bg-white/5 text-slate-400"
            }`}
            title={connected ? "Realtime seat updates active" : "Connecting…"}
          >
            <span aria-hidden className={`h-1.5 w-1.5 rounded-full ${connected ? "animate-pulse bg-teal-300" : "bg-slate-500"}`} />
            Live
          </span>
        </div>
      </div>

      {/* Progress */}
      <div className="mb-6">
        <div className="flex items-center justify-between text-[11px] font-semibold uppercase tracking-wider text-slate-500">
          {visibleSteps.map((s) => (
            <span key={s} className={s === step ? "text-teal-300" : undefined}>
              {STEP_LABELS[s]}
            </span>
          ))}
        </div>
        <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-white/10">
          <div ref={barRef} className="h-full rounded-full bg-gradient-to-r from-teal-400 to-amber-300" style={{ width: "25%" }} />
        </div>
      </div>

      {step === "DETAILS" && (
        <DetailsStep event={event} onCompleted={() => setStep("SEATS")} />
      )}
      {step === "SEATS" &&
        (assigned ? (
          <SeatStep event={event} onContinue={() => setStep("REVIEW")} />
        ) : (
          <GAOverviewStep event={event} onContinue={() => setStep("REVIEW")} />
        ))}
      {step === "REVIEW" && (
        <ReviewStep
          event={event}
          onBack={() => setStep("SEATS")}
          onContinue={() => setStep("CONFIRM")}
        />
      )}
      {step === "CONFIRM" && (
        <ConfirmStep
          event={event}
          onBooked={(bookingId) => {
            completedRef.current = true;
            resetWizard();
            navigate(`/bookings/${bookingId}/confirmed`);
          }}
          onConflict={(message) => {
            showToast(message);
            useBookingViewStore.getState().reset();
            setStep("SEATS");
          }}
        />
      )}

      {/* Hold expired modal */}
      {holdExpiredOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-navy-950/80 p-4 backdrop-blur-sm" role="dialog" aria-modal="true" aria-label="Hold expired">
          <div className="w-full max-w-sm rounded-2xl border border-amber-300/30 bg-navy-900 p-6 text-center shadow-soft-glow">
            <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-amber-400/15 text-2xl">⏳</div>
            <h2 className="text-lg font-bold text-slate-100">Your hold expired</h2>
            <p className="mt-2 text-sm text-slate-400">
              The seats were released back to the venue. Your selection was cleared — please pick your seats again.
            </p>
            <button
              type="button"
              onClick={() => {
                setHoldExpiredOpen(false);
                setStep("SEATS");
              }}
              className="mt-5 w-full rounded-xl bg-amber-400 px-4 py-2.5 text-sm font-bold text-navy-950 hover:bg-amber-300"
            >
              Choose seats again
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
