import { getDb } from "../../db/client.js";
import { createAppError } from "../../shared/errors/app-error.js";

export async function findEventSeats(
  eventId: string,
  sectionId: string,
) {
  return getDb().eventSeat.findMany({
    where: {
      eventId,
      seat: {
        sectionId,
      },
    },
    include: {
      seat: {
        include: {
          section: true,
        },
      },
    },
    orderBy: {
      seat: {
        row: "asc",
      },
    },
  });
}

export async function findEventSeat(
  eventId: string,
  eventSeatId: string,
) {
  const seat = await getDb().eventSeat.findFirst({
    where: {
      id: eventSeatId,
      eventId,
    },
    include: {
      seat: {
        include: {
          section: true,
        },
      },
    },
  });
  if (!seat) {
    throw createAppError(
      404,
      "Event seat not found",
      "EVENT_SEAT_NOT_FOUND",
    );
  }
  return seat;
}
