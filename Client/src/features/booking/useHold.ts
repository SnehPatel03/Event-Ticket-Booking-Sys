import { useEffect, useRef } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { apiClient } from "../../api/client";
import { seatKeys } from "./useEventSeats";
import { useBookingWizardStore } from "../../store/useBookingWizardStore";
import type { Hold } from "./types";

/**
 * Hold lifecycle. The wizard store mirrors the latest hold for immediate UI,
 * but GET /holds/me is always the source of truth.
 */
export function useHold(eventId: string | null) {
  const queryClient = useQueryClient();
  const setHold = useBookingWizardStore((s) => s.setHold);
  const invalidateSeats = () => {
    if (eventId) queryClient.invalidateQueries({ queryKey: seatKeys.all(eventId) });
  };

  const holdQuery = useQuery({
    queryKey: ["hold", eventId],
    queryFn: () => apiClient.holds.getMine(eventId!),
    enabled: !!eventId,
    refetchInterval: 15_000,
  });

  const createHold = useMutation({
    mutationFn: (eventSeatIds: string[]) => apiClient.holds.create(eventId!, eventSeatIds),
    onSuccess: (hold: Hold) => {
      setHold(hold);
      invalidateSeats();
    },
  });

  const cancelHold = useMutation({
    mutationFn: () => apiClient.holds.cancel(eventId!),
    onSettled: () => {
      setHold(null);
      invalidateSeats();
      if (eventId) queryClient.invalidateQueries({ queryKey: ["hold", eventId] });
    },
  });

  return {
    hold: holdQuery.data ?? null,
    holdLoading: holdQuery.isLoading,
    createHold,
    cancelHold,
  };
}

/** Fires once when the active hold expires while the user is mid-booking. */
export function useHoldExpiry(expiresAt: string | null | undefined, onExpired: () => void) {
  const firedRef = useRef(false);
  useEffect(() => {
    firedRef.current = false;
  }, [expiresAt]);
  useEffect(() => {
    if (!expiresAt) return;
    const check = () => {
      const remaining = Date.parse(expiresAt) - (Date.now() + apiClient.clock.getOffsetMs());
      if (remaining <= 0 && !firedRef.current) {
        firedRef.current = true;
        onExpired();
      }
    };
    check();
    const interval = setInterval(check, 500);
    return () => clearInterval(interval);
  }, [expiresAt, onExpired]);
}
