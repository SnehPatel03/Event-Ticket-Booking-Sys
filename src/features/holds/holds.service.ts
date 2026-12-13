import type { Clock } from "../../shared/clock.js";

import {
  findMyHolds,
  holdEventSeats,
  releaseMyHolds,
} from "./holds.repository.js";

export function createHoldsService(clock: Clock) {
  return {
    async create(
      eventId: string,
      userId: string,
      eventSeatIds: string[],
    ) {
      const now = clock.now();
      return holdEventSeats(
        eventId,
        userId,
        eventSeatIds,
        now,
        new Date(now.getTime() + 5 * 60 * 1000),
      );
    },
    async release(eventId: string, userId: string) {
      return releaseMyHolds(eventId, userId);
    },
    async getMine(eventId: string, userId: string) {
      return findMyHolds(eventId, userId, clock.now());
    },
  };
}
