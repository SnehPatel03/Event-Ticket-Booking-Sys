import { useEffect, useState } from "react";
import { create } from "zustand";
import { useQueryClient } from "@tanstack/react-query";
import { io, type Socket } from "socket.io-client";

import { useMocks } from "../../api/client";
import { createMockSocket, type MockSocket } from "../../mocks/mockSocket";
import { useBookingWizardStore } from "../../store/useBookingWizardStore";
import { useAuthStore } from "../../store/auth";
import { seatKeys } from "./useEventSeats";
import type { Seat } from "./types";

/** Short color flash on seats affected by socket events. */
interface SeatFlashState {
  flashes: Record<string, number>;
  flash(seatId: string): void;
}

export const useSeatFlashStore = create<SeatFlashState>((set) => ({
  flashes: {},
  flash: (seatId) =>
    set((state) => ({ flashes: { ...state.flashes, [seatId]: performance.now() } })),
}));

export interface SeatEventPayload {
  eventId?: string;
  eventSeatId?: string;
  eventSeatIds?: string[];
  userId?: string;
  sectionId?: string;
  seatsAvailable?: number;
}

type ToastHandler = (message: string) => void;
let toastHandler: ToastHandler | null = null;

/** Registered by the wizard so socket events can raise toasts. */
export function registerSocketToast(showToast: ToastHandler) {
  toastHandler = showToast;
}

/**
 * Realtime seat notifications. Sockets are notifications only: on reconnect we
 * refetch seats and the active hold from the API.
 */
export function useEventSocket(eventId: string | null): { connected: boolean } {
  const [connected, setConnected] = useState(false);
  const queryClient = useQueryClient();

  useEffect(() => {
    if (!eventId) return;

    const patchSeat = (eventSeatId: string, patch: Partial<Seat>) => {
      queryClient.setQueriesData<Seat[] | undefined>(
        { queryKey: seatKeys.all(eventId) },
        (seats) => {
          if (!seats) return seats;
          const index = seats.findIndex((s) => s.eventSeatId === eventSeatId);
          if (index === -1) return seats;
          const next = [...seats];
          next[index] = { ...next[index], ...patch };
          return next;
        },
      );
      useSeatFlashStore.getState().flash(eventSeatId);
    };

    const refetchEverything = () => {
      queryClient.invalidateQueries({ queryKey: seatKeys.all(eventId) });
      queryClient.invalidateQueries({ queryKey: ["hold", eventId] });
    };

    let hasConnectedOnce = false;

    const socket: MockSocket | Socket = useMocks
      ? createMockSocket(eventId)
      : io(import.meta.env.VITE_API_URL ?? "", {
          auth: { token: sessionStorage.getItem("venux-auth-token") },
          transports: ["websocket", "polling"],
        });

    if (useMocks) {
      const mock = socket as MockSocket;
      mock.on("connect", () => {
        setConnected(true);
        if (hasConnectedOnce) refetchEverything();
        hasConnectedOnce = true;
      });
      mock.on("disconnect", () => setConnected(false));
      mock.connect();
    } else {
      const real = socket as Socket;
      real.on("connect", () => {
        setConnected(true);
        real.emit("join-event", eventId);
        if (hasConnectedOnce) refetchEverything();
        hasConnectedOnce = true;
      });
      real.on("disconnect", () => setConnected(false));
    }

    const handleSeatEvent = (status: Seat["status"]) => (payload: SeatEventPayload) => {
      if (payload.eventId && payload.eventId !== eventId) return;
      const eventSeatIds = payload.eventSeatIds ?? (payload.eventSeatId ? [payload.eventSeatId] : []);
      if (eventSeatIds.length === 0) {
        refetchEverything();
        return;
      }
      const ownChange = payload.userId != null && payload.userId === useAuthStore.getState().user?.id;
      for (const eventSeatId of eventSeatIds) {
        patchSeat(eventSeatId, { status, heldByMe: status === "HELD" && ownChange });
        const wizard = useBookingWizardStore.getState();
        if (
          !ownChange && wizard.eventId === eventId &&
          (status === "HELD" || status === "SOLD") &&
          wizard.selectedSeatIds.includes(eventSeatId)
        ) {
          wizard.setSelectedSeatIds(wizard.selectedSeatIds.filter((id) => id !== eventSeatId));
          toastHandler?.("One of your selected seats was just taken by another fan.");
        }
      }
    };

    socket.on("seat:held", handleSeatEvent("HELD"));
    socket.on("seat:released", handleSeatEvent("AVAILABLE"));
    socket.on("seat:sold", handleSeatEvent("SOLD"));
    socket.on("event:availability-updated", () => {
      queryClient.invalidateQueries({ queryKey: ["event", eventId] });
      queryClient.invalidateQueries({ queryKey: seatKeys.all(eventId) });
    });

    return () => {
      if (useMocks) {
        (socket as MockSocket).disconnect();
      } else {
        (socket as Socket).disconnect();
      }
    };
  }, [eventId, queryClient]);

  return { connected };
}
