import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useMemo, useState } from "react";

import { ApiError, apiClient } from "../../api/client";
import type { ApiBooking } from "../../api/client";
import { TicketCard } from "./TicketCard";

type BookingTab = "upcoming" | "past" | "cancelled";

export function MyBookingsPage() {
  const queryClient = useQueryClient();
  const [tab, setTab] = useState<BookingTab>("upcoming");
  const [ticket, setTicket] = useState<ApiBooking | null>(null);
  const [cancelTarget, setCancelTarget] = useState<ApiBooking | null>(null);
  const [error, setError] = useState("");
  const query = useQuery({ queryKey: ["my-bookings"], queryFn: () => apiClient.bookings.listMine() });
  const cancelMutation = useMutation({
    mutationFn: (bookingId: string) => apiClient.bookings.cancel(bookingId),
    onSuccess: async () => {
      setCancelTarget(null);
      setError("");
      await queryClient.invalidateQueries({ queryKey: ["my-bookings"] });
    },
    onError: (cause) => {
      const apiError = cause instanceof ApiError ? cause : null;
      setError(apiError?.status === 403 ? "You can’t cancel this booking." : apiError?.status === 409 ? "This booking has already changed." : cause instanceof Error ? cause.message : "The booking could not be cancelled.");
    },
  });
  const bookings = useMemo(() => (query.data ?? []).filter((booking) => {
    const past = new Date(booking.event.dateTime).getTime() <= Date.now();
    if (tab === "cancelled") return booking.status === "CANCELLED";
    if (tab === "past") return booking.status !== "CANCELLED" && past;
    return booking.status !== "CANCELLED" && !past;
  }), [query.data, tab]);

  return <main className="mx-auto max-w-7xl space-y-8 px-4 py-10">
    <header><p className="text-sm font-semibold uppercase tracking-[0.25em] text-teal-300">Your VenuX account</p><h1 className="mt-3 text-4xl font-black text-white">My bookings</h1><p className="mt-2 text-slate-400">Your tickets and event plans, all in one place.</p></header>
    <div className="flex flex-wrap gap-2" role="tablist" aria-label="Booking history">{(["upcoming", "past", "cancelled"] as const).map((item) => <button key={item} type="button" role="tab" aria-selected={tab === item} onClick={() => setTab(item)} className={`rounded-full border px-4 py-2 text-sm capitalize ${tab === item ? "border-teal-300 bg-teal-400 text-navy-950" : "border-white/15 text-slate-300"}`}>{item}</button>)}</div>
    {error && <p role="alert" className="rounded-xl border border-red-300/20 bg-red-300/10 px-4 py-3 text-red-100">{error}</p>}
    {query.isLoading ? <div className="grid gap-5 md:grid-cols-2">{[0, 1, 2, 3].map((item) => <div key={item} className="h-56 animate-pulse rounded-2xl bg-white/5 motion-reduce:animate-none" />)}</div> : query.isError ? <div role="alert" className="rounded-2xl border border-red-300/20 bg-red-300/5 p-8 text-center text-red-100">Bookings couldn’t load. <button type="button" className="underline" onClick={() => void query.refetch()}>Try again</button></div> : bookings.length === 0 ? <div className="rounded-3xl border border-dashed border-white/15 px-6 py-16 text-center"><h2 className="text-xl font-bold text-white">No {tab} bookings</h2><p className="mt-2 text-slate-400">When you book an event, it will appear here.</p></div> : <div className="grid gap-5 md:grid-cols-2">{bookings.map((booking) => <BookingCard key={booking.id} booking={booking} onViewTicket={() => setTicket(booking)} onCancel={() => setCancelTarget(booking)} />)}</div>}

    {ticket && <div className="fixed inset-0 z-50 overflow-y-auto bg-black/75 p-4 backdrop-blur-sm" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) setTicket(null); }}><div role="dialog" aria-modal="true" aria-label="Ticket details" className="mx-auto my-8 max-w-3xl"><button type="button" onClick={() => setTicket(null)} className="mb-3 rounded-lg border border-white/20 px-3 py-2 text-sm text-white">Close ticket</button><TicketCard booking={ticket} /></div></div>}
    {cancelTarget && <div className="fixed inset-0 z-50 grid place-items-center bg-black/75 p-4" role="presentation"><div role="alertdialog" aria-modal="true" aria-labelledby="cancel-title" className="w-full max-w-md rounded-2xl border border-white/10 bg-navy-900 p-6 shadow-2xl"><h2 id="cancel-title" className="text-xl font-bold text-white">Cancel this booking?</h2><p className="mt-3 text-sm leading-6 text-slate-300">Your booking for {cancelTarget.event.name} will be cancelled. The event’s cancellation rules will be checked by the server.</p><div className="mt-6 flex justify-end gap-3"><button type="button" onClick={() => setCancelTarget(null)} className="rounded-lg border border-white/15 px-4 py-2 text-white">Keep booking</button><button type="button" disabled={cancelMutation.isPending} onClick={() => cancelMutation.mutate(cancelTarget.id)} className="rounded-lg bg-red-400 px-4 py-2 font-bold text-navy-950 disabled:opacity-50">{cancelMutation.isPending ? "Cancelling…" : "Cancel booking"}</button></div></div></div>}
  </main>;
}

function BookingCard({ booking, onViewTicket, onCancel }: { booking: ApiBooking; onViewTicket(): void; onCancel(): void }) {
  return <article className="rounded-2xl border border-white/10 bg-navy-900/70 p-6 transition hover:border-teal-300/30">
    <div className="flex items-start justify-between gap-3"><div><p className="text-xs font-bold uppercase tracking-widest text-teal-300">{booking.event.venue}</p><h2 className="mt-2 text-xl font-bold text-white">{booking.event.name}</h2></div><span className={`rounded-full px-3 py-1 text-xs font-bold ${booking.status === "CANCELLED" ? "bg-slate-500/15 text-slate-300" : "bg-emerald-300/10 text-emerald-200"}`}>{booking.status}</span></div>
    <p className="mt-3 text-sm text-slate-300">{new Date(booking.event.dateTime).toLocaleString()}</p><p className="mt-1 text-sm text-slate-400">{booking.tickets} ticket{booking.tickets === 1 ? "" : "s"}{booking.seats.length ? ` · ${booking.seats.map((seat) => `${seat.sectionName} ${seat.rowLabel}${seat.seatNumber}`).join(", ")}` : ""}</p>
    <div className="mt-5 flex items-center justify-between border-t border-white/10 pt-4"><span className="font-semibold text-white">{new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR" }).format(booking.totalPrice)}</span><span className="text-xs text-slate-500">Ref {booking.reference.slice(0, 12)}</span></div>
    <div className="mt-5 flex gap-3"><button type="button" disabled={booking.status === "CANCELLED"} onClick={onViewTicket} className="rounded-lg bg-amber-400 px-4 py-2 text-sm font-bold text-navy-950 disabled:opacity-50">View ticket</button>{booking.canCancel && <button type="button" onClick={onCancel} className="rounded-lg border border-red-300/30 px-4 py-2 text-sm text-red-200">Cancel</button>}</div>
  </article>;
}
