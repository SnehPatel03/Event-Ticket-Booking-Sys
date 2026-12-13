import { useQuery, type UseQueryResult } from "@tanstack/react-query";

import { apiClient } from "../../api/client";
import type { Seat } from "./types";

export const seatKeys = {
  all: (eventId: string) => ["seats", eventId] as const,
  section: (eventId: string, sectionId: string) => ["seats", eventId, sectionId] as const,
  seat: (eventId: string, eventSeatId: string) => ["seat", eventId, eventSeatId] as const,
};

/** Seats for one section only — never the whole stadium. Cached per section. */
export function useEventSeats(
  eventId: string,
  sectionId: string | null,
): UseQueryResult<Seat[], Error> {
  return useQuery({
    queryKey: sectionId ? seatKeys.section(eventId, sectionId) : ["seats", eventId, "none"],
    queryFn: () => apiClient.seats.getSection(eventId, sectionId!),
    enabled: !!sectionId,
    staleTime: 20_000,
  });
}

/** Seat detail (guarantees viewMetadata for the first-person view). */
export function useSeatDetail(eventId: string, eventSeatId: string | null): UseQueryResult<Seat, Error> {
  return useQuery({
    queryKey: eventSeatId ? seatKeys.seat(eventId, eventSeatId) : ["seat", eventId, "none"],
    queryFn: () => apiClient.seats.getSeat(eventId, eventSeatId!),
    enabled: !!eventSeatId,
    staleTime: 20_000,
  });
}

/**
 * Seats for the current selection (max MAX_TICKETS_PER_BOOKING individual
 * lookups) — works even after a refresh when no section is open, and always
 * carries authoritative server prices.
 */
export function useSelectedSeats(eventId: string, eventSeatIds: string[]): Seat[] {
  const seat1 = useSeatDetail(eventId, eventSeatIds[0] ?? null).data;
  const seat2 = useSeatDetail(eventId, eventSeatIds[1] ?? null).data;
  const seat3 = useSeatDetail(eventId, eventSeatIds[2] ?? null).data;
  const seat4 = useSeatDetail(eventId, eventSeatIds[3] ?? null).data;
  const seat5 = useSeatDetail(eventId, eventSeatIds[4] ?? null).data;
  const seat6 = useSeatDetail(eventId, eventSeatIds[5] ?? null).data;
  return [seat1, seat2, seat3, seat4, seat5, seat6].filter(
    (seat): seat is Seat => !!seat,
  );
}
