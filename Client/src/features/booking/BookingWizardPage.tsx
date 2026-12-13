import { useQuery, useQueryClient } from "@tanstack/react-query";
import { lazy, Suspense, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";

import { ApiError, apiClient } from "../../api/client";
import type { ApiSeat } from "../../api/client";
import { useToast } from "../../app/Providers";
import { MAX_TICKETS_PER_BOOKING } from "../../lib/constants";
import { useAuthStore } from "../../store/auth";
import { useBookingWizardStore } from "../../store/bookingWizard";
import { inferVenueType } from "../../three/venueSceneRegistry";
import { useEventSocket } from "../../three/hooks/useEventSocket";
import { toggleSeatSelection } from "./selection";

const VenueCanvas = lazy(() => import("../../three/VenueCanvas").then((module) => ({ default: module.VenueCanvas })));

function money(value: number) {
  return new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 0 }).format(value);
}

export function BookingWizardPage() {
  const { eventId = "" } = useParams();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { showToast } = useToast();
  const user = useAuthStore((state) => state.user);
  const wizard = useBookingWizardStore();
  const [expiresAt, setExpiresAt] = useState<string | null>(null);
  const [remainingMs, setRemainingMs] = useState<number | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [bookingError, setBookingError] = useState("");
  const [viewSeatId, setViewSeatId] = useState<string | null>(null);
  const expiryHandled = useRef(false);
  const handleLostSeat = useCallback(() => {
    const message = "A seat in your selection was taken. Please choose another seat.";
    setBookingError(message);
    showToast(message);
  }, [showToast]);
  const liveStatus = useEventSocket(eventId, handleLostSeat);

  const eventQuery = useQuery({
    queryKey: ["event", eventId],
    queryFn: () => apiClient.events.getDetail(eventId),
    enabled: Boolean(eventId),
  });
  const event = eventQuery.data;
  const assigned = event?.seatingMode === "ASSIGNED";

  useEffect(() => {
    wizard.begin(eventId);
  }, [eventId, wizard.begin]);

  const holdsQuery = useQuery({
    queryKey: ["holds", eventId],
    queryFn: () => apiClient.holds.getMine(eventId),
    enabled: Boolean(eventId && assigned),
    refetchOnWindowFocus: true,
  });
  useEffect(() => {
    if (!assigned || !holdsQuery.isSuccess) return;
    if (holdsQuery.data.holds.length) {
      const existing = new Map(wizard.selectedSeats.map((seat) => [seat.eventSeatId, seat]));
      wizard.setSelectedSeats(holdsQuery.data.holds.map((seat) => ({ ...existing.get(seat.eventSeatId), ...seat, sectionName: seat.sectionName || existing.get(seat.eventSeatId)?.sectionName || "" })));
      setExpiresAt(holdsQuery.data.expiresAt);
    } else if (!expiresAt) {
      wizard.setSelectedSeats([]);
      setExpiresAt(null);
    }
  // Server holds, rather than persisted client selection, define a valid seat hold.
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [assigned, holdsQuery.data, holdsQuery.isSuccess]);

  const sectionId = wizard.sectionId ?? event?.sections?.[0]?.id ?? "";
  useEffect(() => {
    if (assigned && !wizard.sectionId && event?.sections?.[0]) {
      wizard.setSection(event.sections[0].id);
    }
  }, [assigned, event?.sections, wizard.sectionId, wizard.setSection]);

  const seatsQuery = useQuery({
    queryKey: ["event-seats", eventId, sectionId],
    queryFn: () => apiClient.seats.list(eventId, sectionId),
    enabled: Boolean(eventId && sectionId && assigned && wizard.step === 2),
    staleTime: 5_000,
  });
  const sceneType = inferVenueType(event?.venueDetails?.venueType, event?.category);
  const selectedSeatIds = useMemo(() => wizard.selectedSeats.map((seat) => seat.eventSeatId), [wizard.selectedSeats]);

  const releaseHolds = useCallback(async () => {
    if (eventId && assigned) {
      try { await apiClient.holds.release(eventId); } catch { /* best-effort cleanup */ }
    }
  }, [assigned, eventId]);

  useEffect(() => () => { void releaseHolds(); }, [releaseHolds]);

  useEffect(() => {
    function handleEscape(event: KeyboardEvent) {
      if (event.key !== "Escape") return;
      if (viewSeatId) setViewSeatId(null);
      else if (viewLevelForStep(wizard.step, sectionId) !== "OVERVIEW") wizard.setSection(null);
    }
    window.addEventListener("keydown", handleEscape);
    return () => window.removeEventListener("keydown", handleEscape);
  }, [sectionId, viewSeatId, wizard.setSection, wizard.step]);

  const handleExpiry = useCallback(async () => {
    if (expiryHandled.current) return;
    expiryHandled.current = true;
    await releaseHolds();
    wizard.setSelectedSeats([]);
    setExpiresAt(null);
    wizard.setStep(2);
    setBookingError("Your seat hold expired. Select your seats again.");
    showToast("Your hold expired. Pick your seats again.");
    void queryClient.invalidateQueries({ queryKey: ["event-seats", eventId] });
  }, [eventId, queryClient, releaseHolds, showToast, wizard]);

  useEffect(() => {
    if (!expiresAt) {
      setRemainingMs(null);
      return;
    }
    expiryHandled.current = false;
    const update = () => {
      const remaining = new Date(expiresAt).getTime() - apiClient.getServerTimeOffset() - Date.now();
      setRemainingMs(remaining);
      if (remaining <= 0) void handleExpiry();
    };
    update();
    const timer = window.setInterval(update, 1000);
    return () => window.clearInterval(timer);
  }, [expiresAt, handleExpiry]);

  function toggleSeat(seat: ApiSeat) {
    const result = toggleSeatSelection(wizard.selectedSeats, seat, wizard.quantity);
    if (!result.ok) {
      if (result.reason === "LIMIT_REACHED") showToast(`You can select up to ${MAX_TICKETS_PER_BOOKING} seats per booking.`);
      else showToast("That seat is no longer available.");
      return;
    }
    wizard.setSelectedSeats(result.seats);
  }

  async function goToReview() {
    setBookingError("");
    if (assigned) {
      if (wizard.selectedSeats.length !== wizard.quantity) {
        setBookingError(`Choose exactly ${wizard.quantity} seats to continue.`);
        return;
      }
      try {
        const result = await apiClient.holds.create(eventId, selectedSeatIds);
        setExpiresAt(result.expiresAt);
        expiryHandled.current = false;
      } catch (error) {
        const message = error instanceof Error ? error.message : "Those seats could not be held.";
        setBookingError(message);
        wizard.setStep(2);
        void queryClient.invalidateQueries({ queryKey: ["event-seats", eventId] });
        return;
      }
    }
    wizard.setStep(3);
  }

  async function confirmBooking() {
    if (!event || submitting) return;
    setSubmitting(true);
    setBookingError("");
    try {
      const payload = assigned
        ? { eventSeatIds: selectedSeatIds }
        : { tickets: wizard.quantity };
      const result = await apiClient.bookings.book(event.id, payload);
      await queryClient.invalidateQueries({ queryKey: ["my-bookings"] });
      wizard.reset();
      navigate(`/bookings/${result.booking.id}/confirmed`);
    } catch (error) {
      const apiError = error instanceof ApiError ? error : null;
      setBookingError(error instanceof Error ? error.message : "Booking could not be confirmed.");
      if (apiError?.status === 409 || apiError?.status === 422) {
        if (assigned) {
          wizard.setStep(2);
          setExpiresAt(null);
          void queryClient.invalidateQueries({ queryKey: ["event-seats", eventId] });
        }
      }
    } finally {
      setSubmitting(false);
    }
  }

  if (eventQuery.isLoading || !event) {
    if (eventQuery.isError) return <main className="mx-auto max-w-3xl px-4 py-20 text-center"><h1 className="text-2xl font-bold text-white">Event could not load</h1><Link to="/events" className="mt-5 inline-block text-teal-200">Back to events</Link></main>;
    return <main className="mx-auto max-w-5xl space-y-6 px-4 py-12"><div className="h-10 w-2/3 animate-pulse rounded bg-white/10 motion-reduce:animate-none" /><div className="h-[60vh] animate-pulse rounded-3xl bg-white/5 motion-reduce:animate-none" /></main>;
  }

  const maxQuantity = Math.min(MAX_TICKETS_PER_BOOKING, event.seatsAvailable);
  const selectedTotal = assigned
    ? wizard.selectedSeats.reduce((sum, seat) => sum + seat.price, 0)
    : event.ticketPrice * wizard.quantity;
  const timerText = remainingMs === null ? null : `${String(Math.floor(Math.max(remainingMs, 0) / 60_000)).padStart(2, "0")}:${String(Math.floor((Math.max(remainingMs, 0) % 60_000) / 1000)).padStart(2, "0")}`;
  const viewLevel = viewSeatId ? "SEAT" : wizard.step === 2 && sectionId ? "SECTION" : "OVERVIEW";

  return (
    <main className="mx-auto max-w-7xl space-y-8 px-4 py-8 pb-32">
      <header className="flex flex-wrap items-start justify-between gap-4">
        <div><Link to={`/events/${event.id}`} className="text-sm text-teal-200">← {event.name}</Link><h1 className="mt-3 text-3xl font-black text-white md:text-4xl">Book your tickets</h1><p className="mt-2 text-slate-300">{event.venue} · {new Date(event.dateTime).toLocaleString()}</p></div>
        <div className="flex items-center gap-3">{wizard.step === 2 && <span className={`rounded-full border px-3 py-1 text-xs ${liveStatus === "LIVE" ? "border-emerald-300/30 bg-emerald-300/10 text-emerald-200" : "border-white/10 text-slate-400"}`}><i className={`mr-2 inline-block h-1.5 w-1.5 rounded-full ${liveStatus === "LIVE" ? "bg-emerald-300" : "bg-slate-500"}`} />{liveStatus === "LIVE" ? "Live" : "Reconnecting"}</span>}{timerText && <div aria-live="polite" className={`rounded-xl border px-4 py-3 font-mono text-lg font-bold ${remainingMs !== null && remainingMs <= 60_000 ? "border-amber-300/50 bg-amber-400/10 text-amber-200" : "border-white/10 bg-navy-900 text-teal-100"}`}>Hold expires in {timerText}</div>}</div>
      </header>

      <ol aria-label="Booking progress" className="grid grid-cols-3 gap-2">
        {["Details", assigned ? "Choose seats" : "Venue", "Review"].map((label, index) => <li key={label} className={`rounded-xl border px-3 py-3 text-center text-sm ${wizard.step === index + 1 || (!assigned && index === 1 && wizard.step === 3) ? "border-teal-300/50 bg-teal-400/10 text-teal-100" : "border-white/10 text-slate-500"}`}><span className="mr-2 font-bold">0{index + 1}</span>{label}</li>)}
      </ol>

      {bookingError && <div role="alert" className="rounded-xl border border-red-400/30 bg-red-400/10 px-4 py-3 text-red-100">{bookingError}</div>}

      {wizard.step === 1 && <section className="grid gap-8 lg:grid-cols-[1fr_0.7fr]">
        <div className="rounded-3xl border border-white/10 bg-navy-900/60 p-6 md:p-8"><h2 className="text-xl font-bold text-white">Your booking details</h2><p className="mt-2 text-sm text-slate-400">Tickets will be booked to your signed-in account, {user?.email}.</p>
          <label className="mt-7 block text-sm font-medium text-slate-300" htmlFor="ticket-quantity">Ticket quantity</label>
          <div className="mt-2 flex max-w-xs items-center gap-3"><button type="button" aria-label="Decrease ticket quantity" disabled={wizard.quantity <= 1} onClick={() => wizard.setQuantity(Math.max(1, wizard.quantity - 1))} className="h-11 w-11 rounded-xl border border-white/15 text-xl text-white disabled:opacity-40">−</button><input id="ticket-quantity" type="number" min={1} max={maxQuantity} value={wizard.quantity} onChange={(e) => wizard.setQuantity(Math.max(1, Math.min(maxQuantity, Number(e.target.value) || 1)))} className="h-11 w-20 rounded-xl border border-white/15 bg-navy-950 text-center font-bold text-white"/><button type="button" aria-label="Increase ticket quantity" disabled={wizard.quantity >= maxQuantity} onClick={() => wizard.setQuantity(Math.min(maxQuantity, wizard.quantity + 1))} className="h-11 w-11 rounded-xl border border-white/15 text-xl text-white disabled:opacity-40">+</button></div>
          <p className="mt-3 text-sm text-slate-400">Maximum {MAX_TICKETS_PER_BOOKING} tickets per booking. You can make another booking after this one.</p>
          <p className="mt-6 text-sm text-slate-400">{assigned ? "Choose your section and seats in the next step." : "General admission tickets are not assigned to seats."}</p>
        </div>
        <aside className="rounded-3xl border border-white/10 bg-gradient-to-br from-navy-900 to-[#103338] p-6"><p className="text-xs uppercase tracking-widest text-teal-200">Your event</p><h2 className="mt-3 text-2xl font-bold text-white">{event.name}</h2><p className="mt-2 text-slate-300">{event.venue}</p><div className="mt-6 border-t border-white/10 pt-5"><p className="text-sm text-slate-400">Starting at</p><p className="text-2xl font-black text-amber-200">{money(event.ticketPrice)}</p></div></aside>
      </section>}

      {wizard.step === 2 && assigned && <section className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3"><div><p className="text-xs text-slate-500">Venue {sectionId ? `› ${event.sections.find((section) => section.id === sectionId)?.name ?? "Section"}` : ""}{viewSeatId ? ` › ${wizard.selectedSeats.find((seat) => seat.eventSeatId === viewSeatId)?.rowLabel ?? "Row"} ${wizard.selectedSeats.find((seat) => seat.eventSeatId === viewSeatId)?.seatNumber ?? "Seat"}` : ""}</p><h2 className="mt-1 text-2xl font-bold text-white">Choose {wizard.quantity} seats</h2><p className="mt-1 text-sm text-slate-400">Choose a section, then tap available seats. Selected seats are amber.</p></div><button type="button" onClick={() => { setViewSeatId(null); wizard.setSection(null); }} className="rounded-lg border border-white/15 px-3 py-2 text-sm text-slate-200">Venue overview</button></div>
        {event.sections.length > 0 && <div className="flex flex-wrap gap-2">{event.sections.map((section) => <button key={section.id} type="button" aria-pressed={sectionId === section.id} onClick={() => { wizard.setSection(section.id); setViewSeatId(null); }} className={`rounded-full border px-4 py-2 text-sm ${sectionId === section.id ? "border-amber-300 bg-amber-400 text-navy-950" : "border-white/15 text-slate-200"}`}>{section.name}</button>)}</div>}
        <Suspense fallback={<div className="h-[60vh] min-h-[420px] animate-pulse rounded-3xl bg-white/5 motion-reduce:animate-none" />}>
          <VenueCanvas venueType={sceneType} sections={event.sections} modelUrl={event.layout?.modelUrl} selectedSectionId={sectionId} onSelectSection={(id) => { wizard.setSection(id); setViewSeatId(null); }} seats={seatsQuery.data ?? []} selectedSeatIds={selectedSeatIds} focusedSeatId={viewSeatId} onToggleSeat={toggleSeat} onFocusSeat={(seat) => setViewSeatId(seat.eventSeatId)} viewLevel={viewLevel} />
        </Suspense>
        <div className="flex flex-wrap items-center gap-x-5 gap-y-2 text-xs text-slate-300"><span><i className="mr-2 inline-block h-3 w-3 rounded-sm bg-teal-400"/>Available</span><span><i className="mr-2 inline-block h-3 w-3 rounded-sm bg-amber-400"/>Selected</span><span><i className="mr-2 inline-block h-3 w-3 rounded-sm bg-slate-500"/>Held</span><span><i className="mr-2 inline-block h-3 w-3 rounded-sm bg-slate-700"/>Sold</span></div>
        {seatsQuery.isLoading ? <p className="text-sm text-slate-400">Loading seats for this section…</p> : seatsQuery.isError ? <div role="alert" className="text-red-200">Seats couldn’t load. <button type="button" onClick={() => void seatsQuery.refetch()} className="underline">Try again</button></div> : <div className="flex flex-wrap gap-2" aria-label="Keyboard seat selection">{(seatsQuery.data ?? []).map((seat) => <button key={seat.eventSeatId} type="button" aria-label={`Row ${seat.rowLabel}, seat ${seat.seatNumber}, ${money(seat.price)}`} aria-pressed={selectedSeatIds.includes(seat.eventSeatId)} disabled={seat.status !== "AVAILABLE" && !selectedSeatIds.includes(seat.eventSeatId)} onClick={() => toggleSeat(seat)} onDoubleClick={() => setViewSeatId(seat.eventSeatId)} className={`rounded-lg border px-3 py-2 text-sm ${selectedSeatIds.includes(seat.eventSeatId) ? "border-amber-300 bg-amber-400 text-navy-950" : seat.status === "AVAILABLE" ? "border-teal-300/30 bg-teal-400/10 text-teal-100" : "border-white/5 bg-white/5 text-slate-500"}`}><span>{seat.rowLabel} · {seat.seatNumber}</span><span className="ml-2 text-xs opacity-70">{money(seat.price)}</span></button>)}</div>}
        <div className="flex flex-wrap gap-2">{wizard.selectedSeats.map((seat) => <button key={seat.eventSeatId} type="button" onClick={() => toggleSeat(seat)} className="rounded-full bg-amber-400/15 px-3 py-2 text-sm text-amber-100">{seat.sectionName} · Row {seat.rowLabel} · Seat {seat.seatNumber} ×</button>)}</div>
      </section>}

      {wizard.step === 3 && <section className="grid gap-6 lg:grid-cols-[1fr_0.72fr]">
        <div className="rounded-3xl border border-white/10 bg-navy-900/60 p-6 md:p-8"><h2 className="text-2xl font-bold text-white">Review your booking</h2><p className="mt-2 text-sm text-slate-400">Check the event and ticket details before confirming.</p><dl className="mt-7 space-y-4 text-sm"><div className="flex justify-between gap-4"><dt className="text-slate-400">Event</dt><dd className="text-right font-medium text-white">{event.name}</dd></div><div className="flex justify-between gap-4"><dt className="text-slate-400">Venue</dt><dd className="text-right text-slate-200">{event.venue}</dd></div><div className="flex justify-between gap-4"><dt className="text-slate-400">Tickets</dt><dd className="text-right text-slate-200">{wizard.quantity}</dd></div>{assigned && wizard.selectedSeats.map((seat) => <div key={seat.eventSeatId} className="flex justify-between gap-4"><dt className="text-slate-400">{seat.sectionName} · Row {seat.rowLabel} · Seat {seat.seatNumber}</dt><dd className="text-slate-200">{money(seat.price)}</dd></div>)}{!assigned && <div className="flex justify-between gap-4"><dt className="text-slate-400">Price preview</dt><dd className="text-slate-200">{money(event.ticketPrice)} × {wizard.quantity}</dd></div>}</dl><div className="mt-6 border-t border-white/10 pt-5"><div className="flex justify-between text-lg font-bold"><span className="text-white">Estimated total</span><span className="text-amber-200">{money(selectedTotal)}</span></div><p className="mt-2 text-xs text-slate-500">Final price is calculated by the booking service.</p></div></div>
        <aside className="rounded-3xl border border-teal-300/20 bg-[#0d252d] p-6"><h3 className="font-semibold text-white">Booking as</h3><p className="mt-2 text-slate-300">{user?.email}</p>{assigned && timerText && <p aria-live="polite" className="mt-5 rounded-xl bg-black/20 px-4 py-3 font-mono text-lg text-amber-200">Seat hold · {timerText}</p>}<p className="mt-5 text-sm leading-6 text-slate-400">Your seats stay reserved while this timer is active. Confirm before it reaches zero.</p></aside>
      </section>}

      <footer className="fixed inset-x-0 bottom-0 z-30 border-t border-white/10 bg-navy-950/95 px-4 py-4 backdrop-blur-xl"><div className="mx-auto flex max-w-7xl items-center justify-between gap-4"><div><p className="text-sm text-slate-400">{wizard.step === 1 ? "Step 1 of 4" : wizard.step === 2 ? "Step 2 of 4" : "Review before confirming"}</p><p className="font-semibold text-white">{wizard.step === 2 ? `${wizard.selectedSeats.length} of ${wizard.quantity} seats selected` : `${wizard.quantity} ticket${wizard.quantity === 1 ? "" : "s"}`}</p></div><div className="flex gap-3">{wizard.step !== 1 && <button type="button" disabled={submitting} onClick={() => { if (wizard.step === 3) { void releaseHolds(); setExpiresAt(null); wizard.setStep(assigned ? 2 : 1); } else { void releaseHolds(); wizard.setStep(1); } }} className="rounded-xl border border-white/15 px-5 py-3 font-semibold text-white">Back</button>}{wizard.step === 1 && <button type="button" disabled={!event.seatsAvailable || !maxQuantity} onClick={() => wizard.setStep(assigned ? 2 : 3)} className="rounded-xl bg-amber-400 px-6 py-3 font-bold text-navy-950 disabled:opacity-50">Continue</button>}{wizard.step === 2 && <button type="button" disabled={wizard.selectedSeats.length !== wizard.quantity || submitting} onClick={() => void goToReview()} className="rounded-xl bg-amber-400 px-6 py-3 font-bold text-navy-950 disabled:opacity-50">Hold {wizard.selectedSeats.length} seat{wizard.selectedSeats.length === 1 ? "" : "s"}</button>}{wizard.step === 3 && <button type="button" disabled={submitting || (assigned && remainingMs !== null && remainingMs <= 0)} onClick={() => void confirmBooking()} className="rounded-xl bg-amber-400 px-6 py-3 font-bold text-navy-950 disabled:opacity-50">{submitting ? "Confirming…" : "Confirm booking"}</button>}</div></div></footer>
    </main>
  );
}

function viewLevelForStep(step: 1 | 2 | 3, sectionId: string) {
  return step === 2 && sectionId ? "SECTION" : "OVERVIEW";
}
