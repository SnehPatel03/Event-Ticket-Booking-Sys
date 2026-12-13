import { useQuery } from "@tanstack/react-query";
import { Link, useParams } from "react-router-dom";

import { apiClient } from "../../api/client";
import { TicketCard } from "./TicketCard";

export function BookingConfirmationPage() {
  const { bookingId = "" } = useParams();
  const query = useQuery({ queryKey: ["booking", bookingId], queryFn: () => apiClient.bookings.get(bookingId), enabled: Boolean(bookingId) });
  if (query.isLoading) return <main className="mx-auto max-w-3xl px-4 py-20"><div className="h-96 animate-pulse rounded-3xl bg-white/5 motion-reduce:animate-none" /></main>;
  if (query.isError || !query.data) return <main className="mx-auto max-w-3xl px-4 py-20 text-center"><h1 className="text-3xl font-bold text-white">Ticket unavailable</h1><p className="mt-3 text-slate-300">We couldn’t load this booking.</p><Link className="mt-6 inline-block text-teal-200" to="/my-bookings">View my bookings</Link></main>;
  return <main className="mx-auto max-w-4xl space-y-8 px-4 py-12"><div className="text-center"><div className="mx-auto grid h-16 w-16 place-items-center rounded-full bg-emerald-300/15 text-3xl text-emerald-200" aria-hidden="true">✓</div><h1 className="mt-5 text-3xl font-black text-white md:text-4xl">You’re going!</h1><p className="mt-2 text-slate-300">Your booking is confirmed. Your ticket is ready.</p></div><TicketCard booking={query.data} /><div className="flex flex-wrap justify-center gap-3 print:hidden"><Link to="/my-bookings" className="rounded-xl border border-white/15 px-5 py-3 font-semibold text-white">My bookings</Link><Link to="/events" className="rounded-xl bg-amber-400 px-5 py-3 font-bold text-navy-950">Back to events</Link></div></main>;
}
