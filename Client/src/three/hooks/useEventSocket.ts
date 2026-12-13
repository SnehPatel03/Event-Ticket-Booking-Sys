import { useEffect, useState } from "react";
import { io } from "socket.io-client";
import { useQueryClient } from "@tanstack/react-query";

import type { ApiSeat } from "../../api/client";
import { useAuthStore } from "../../store/auth";
import { useBookingWizardStore } from "../../store/bookingWizard";

export type LiveStatus = "LIVE" | "CONNECTING" | "OFFLINE";

export function useEventSocket(eventId: string, onLostSeat?: (seatIds: string[]) => void) {
  const queryClient = useQueryClient();
  const token = useAuthStore((state) => state.token);
  const userId = useAuthStore((state) => state.user?.id);
  const [status, setStatus] = useState<LiveStatus>("CONNECTING");

  useEffect(() => {
    if (!eventId || !token || import.meta.env.VITE_USE_MOCKS === "true") {
      setStatus("OFFLINE");
      return;
    }
    const apiUrl = import.meta.env.VITE_API_URL ?? "http://localhost:3000";
    const socket = io(new URL(apiUrl).origin, { auth: { token }, transports: ["websocket"] });
    setStatus("CONNECTING");
    const refresh = () => void queryClient.invalidateQueries({ queryKey: ["event-seats", eventId] });
    const onHeld = (payload: { eventSeatIds?: string[]; userId?: string; expiresAt?: string }) => {
      const ids = payload.eventSeatIds ?? [];
      if (payload.userId && payload.userId !== userId) {
        const current = useBookingWizardStore.getState();
        const lost = current.selectedSeats.filter((seat) => ids.includes(seat.eventSeatId)).map((seat) => seat.eventSeatId);
        if (lost.length) {
          current.setSelectedSeats(current.selectedSeats.filter((seat) => !lost.includes(seat.eventSeatId)));
          onLostSeat?.(lost);
        }
      }
      patchSeatQueries(queryClient, eventId, ids, (seat) => ({ ...seat, status: "HELD", heldByMe: payload.userId === userId, holdExpiresAt: payload.expiresAt ?? seat.holdExpiresAt }));
    };
    const onReleased = (payload: { eventSeatIds?: string[] }) => {
      if (!payload.eventSeatIds?.length) refresh();
      else patchSeatQueries(queryClient, eventId, payload.eventSeatIds, (seat) => ({ ...seat, status: "AVAILABLE", heldByMe: false, holdExpiresAt: null }));
    };
    const onSold = (payload: { eventSeatIds?: string[] }) => {
      const ids = payload.eventSeatIds ?? [];
      patchSeatQueries(queryClient, eventId, ids, (seat) => ({ ...seat, status: "SOLD", heldByMe: false, holdExpiresAt: null }));
      const selected = useBookingWizardStore.getState();
      const lost = selected.selectedSeats.filter((seat) => ids.includes(seat.eventSeatId)).map((seat) => seat.eventSeatId);
      if (lost.length) {
        selected.setSelectedSeats(selected.selectedSeats.filter((seat) => !lost.includes(seat.eventSeatId)));
        onLostSeat?.(lost);
      }
    };
    const onAvailability = () => {
      void queryClient.invalidateQueries({ queryKey: ["event", eventId] });
      void queryClient.invalidateQueries({ queryKey: ["events"] });
      refresh();
    };
    socket.on("connect", () => { setStatus("LIVE"); socket.emit("join-event", eventId); refresh(); });
    socket.on("disconnect", () => setStatus("CONNECTING"));
    socket.on("connect_error", () => setStatus("OFFLINE"));
    socket.on("seat:held", onHeld);
    socket.on("seat:released", onReleased);
    socket.on("seat:sold", onSold);
    socket.on("event:availability-updated", onAvailability);
    return () => { socket.disconnect(); setStatus("OFFLINE"); };
  }, [eventId, onLostSeat, queryClient, token, userId]);

  return status;
}

function patchSeatQueries(
  queryClient: ReturnType<typeof useQueryClient>,
  eventId: string,
  ids: string[],
  update: (seat: ApiSeat) => ApiSeat,
) {
  if (!ids.length) return;
  const queries = queryClient.getQueryCache().findAll({ queryKey: ["event-seats", eventId] });
  for (const query of queries) {
    queryClient.setQueryData<ApiSeat[]>(query.queryKey, (seats) => seats?.map((seat) => ids.includes(seat.eventSeatId) ? update(seat) : seat));
  }
}
