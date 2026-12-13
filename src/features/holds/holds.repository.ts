import { getDb } from "../../db/client.js";
import { createAppError } from "../../shared/errors/app-error.js";
import { emitRealtime } from "../../realtime/realtime.js";

export async function holdEventSeats(
  eventId: string,
  userId: string,
  eventSeatIds: string[],
  now: Date,
  expiresAt: Date,
) {
  const createdHolds = await getDb().$transaction(
    async (transaction): Promise<unknown> => {
    const event = await transaction.event.findUnique({
      where: { id: eventId },
      select: {
        id: true,
        dateTime: true,
        seatingMode: true,
      },
      },
    );
    if (!event || event.seatingMode !== "ASSIGNED") {
      throw createAppError(
        422,
        "Event does not use assigned seating",
        "NOT_ASSIGNED_EVENT",
      );
    }
    if (event.dateTime <= now) {
      throw createAppError(
        422,
        "Event has already started",
        "EVENT_ALREADY_STARTED",
      );
    }

    let heldCount = 0;
    for (const eventSeatId of eventSeatIds) {
      const updated = await transaction.eventSeat.updateMany({
        where: {
          id: eventSeatId,
          eventId,
          OR: [
            { status: "AVAILABLE" },
            {
              status: "HELD",
              holdExpiresAt: { lt: now },
            },
          ],
        },
        data: {
          status: "HELD",
          holdUserId: userId,
          holdExpiresAt: expiresAt,
        },
      });
      heldCount += updated.count;
    }

    if (heldCount !== eventSeatIds.length) {
      throw createAppError(
        409,
        "One or more seats are no longer available",
        "SEATS_UNAVAILABLE",
      );
    }

    return transaction.eventSeat.findMany({
      where: {
        id: { in: eventSeatIds },
        eventId,
      },
      include: {
        seat: true,
      },
    });
    emitRealtime(eventId, "seat:held", {
      eventSeatIds,
      userId,
      expiresAt,
    });
    emitRealtime(eventId, "event:availability-updated", {
      eventId,
    });
    return createdHolds;
  });
}

export async function findMyHolds(
  eventId: string,
  userId: string,
  now: Date,
) {
  return getDb().eventSeat.findMany({
    where: {
      eventId,
      status: "HELD",
      holdUserId: userId,
      holdExpiresAt: { gt: now },
    },
    include: {
      seat: true,
    },
  });
}

export async function releaseMyHolds(
  eventId: string,
  userId: string,
) {
  const result = await getDb().eventSeat.updateMany({
    where: {
      eventId,
      status: "HELD",
      holdUserId: userId,
    },
    data: {
      status: "AVAILABLE",
      holdUserId: null,
      holdExpiresAt: null,
    },
  });
  emitRealtime(eventId, "seat:released", {
    eventId,
    userId,
  });
  emitRealtime(eventId, "event:availability-updated", {
    eventId,
  });
  return result;
}
