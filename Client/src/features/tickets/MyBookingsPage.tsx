import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Link } from "react-router-dom";

import { apiClient } from "../../api/client";
import { formatCurrency, formatDateTime } from "../../lib/format";
import { useToast } from "../../app/Providers";
import type { Booking } from "../booking/types";

export function MyBookingsPage() {
  const queryClient = useQueryClient();
  const { showToast } = useToast();
  const bookingsQuery = useQuery({
    queryKey: ["bookings", "me"],
    queryFn: () => apiClient.bookings.getMine(),
  });

  const cancelMutation = useMutation({
    mutationFn: (bookingId: string) => apiClient.bookings.cancel(bookingId),
    onSuccess: (booking: Booking) => {
      showToast(`Booking ${booking.reference} cancelled.`);
      queryClient.invalidateQueries({ queryKey: ["bookings", "me"] });
    },
    onError: (error: { message?: string }) => {
      showToast(error.message ?? "Could not cancel this booking.");
    },
  });

  if (bookingsQuery.isLoading) {
    return (
      <div className="flex min-h-[50vh] items-center justify-center">
        <div className="h-9 w-9 animate-spin rounded-full border-2 border-teal-400/30 border-t-teal-300" />
      </div>
    );
  }

  const bookings = bookingsQuery.data ?? [];

  return (
    <div className="mx-auto max-w-3xl px-4 py-8" data-testid="my-bookings">
      <h1 className="text-xl font-bold text-ink">My bookings</h1>
      {bookings.length === 0 ? (
        <div className="mt-8 rounded-brutal border border-ink/25 bg-surface/60 p-10 text-center">
          <p className="text-sm text-ink/70">No bookings yet.</p>
          <Link
            to="/events"
            className="mt-4 inline-block rounded-brutal bg-primary px-5 py-2.5 text-sm font-bold text-ink hover:bg-primary"
          >
            Browse events
          </Link>
        </div>
      ) : (
        <ul className="mt-6 space-y-3">
          {bookings.map((booking) => (
            <li
              key={booking.id}
              className="flex flex-wrap items-center gap-4 rounded-brutal border border-ink/25 bg-surface/60 p-5"
            >
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-2">
                  <h2 className="truncate text-sm font-bold text-ink">{booking.event.name}</h2>
                  <span
                    className={`rounded-full px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider ${
                      booking.status === "CONFIRMED"
                        ? "bg-primary/15 text-ink/80"
                        : "bg-rose-400/15 text-danger"
                    }`}
                  >
                    {booking.status}
                  </span>
                </div>
                <p className="mt-0.5 text-xs text-ink/70">
                  {booking.venue.name} · {formatDateTime(booking.event.dateTime)}
                </p>
                <p className="mt-1 text-xs text-ink/60">
                  {booking.seats.length > 0
                    ? booking.seats.map((s) => `${s.section} ${s.rowLabel}${s.seatNumber}`).join(" · ")
                    : `General admission × ${booking.tickets}`}{" "}
                  · {formatCurrency(booking.totalPrice)}
                </p>
              </div>
              <div className="flex items-center gap-2">
                <Link
                  to={`/bookings/${booking.id}/confirmed`}
                  className="rounded-brutal border border-ink/25 bg-surface px-3 py-1.5 text-xs font-semibold text-ink transition-colors hover:border-ink hover:text-ink/80"
                >
                  View ticket
                </Link>
                {booking.canCancel && (
                  <button
                    type="button"
                    disabled={cancelMutation.isPending}
                    onClick={() => cancelMutation.mutate(booking.id)}
                    className="rounded-brutal border border-danger/40 bg-danger/10 px-3 py-1.5 text-xs font-semibold text-danger transition-colors hover:bg-danger/15 disabled:opacity-50"
                  >
                    Cancel
                  </button>
                )}
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
