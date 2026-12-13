import { Prisma } from "@prisma/client";

import { getDb } from "../../db/client.js";
import { emitRealtime } from "../../realtime/realtime.js";
import { createAppError } from "../../shared/errors/app-error.js";

export interface BookingEvent {
  id: string;
  dateTime: Date;
  seatsAvailable: number;
  price: number | Prisma.Decimal;
  seatingMode: "GENERAL_ADMISSION" | "ASSIGNED";
}

export interface BookingForCancellation {
  id: string;
  userId: string;
  eventId: string;
  tickets: number;
  status: "confirmed" | "cancelled";
  event: {
    dateTime: Date;
  };
  bookingSeats?: Array<{ eventSeatId: string }>;
}

export async function findEventForBooking(
  eventId: string,
): Promise<BookingEvent | null> {
  return getDb().event.findUnique({
    where: { id: eventId },
    select: {
      id: true,
      dateTime: true,
      seatsAvailable: true,
      price: true,
      seatingMode: true,
    },
  });
}

export async function bookAssignedTicketsRepository(
  userId: string,
  eventId: string,
  eventSeatIds: string[],
  now: Date,
) {
  const createdBooking = await getDb().$transaction(
    async (transaction): Promise<unknown> => {
    const event = await transaction.event.findUnique({
      where: { id: eventId },
      select: {
        id: true,
        dateTime: true,
        seatingMode: true,
      },
    });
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

    const heldSeats = await transaction.eventSeat.findMany({
      where: {
        id: { in: eventSeatIds },
        eventId,
        status: "HELD",
        holdUserId: userId,
        holdExpiresAt: { gt: now },
      },
      select: {
        id: true,
        price: true,
      },
    });
    if (heldSeats.length !== eventSeatIds.length) {
      throw createAppError(
        409,
        "One or more holds are unavailable or expired",
        "SEATS_UNAVAILABLE",
      );
    }

    const totalPrice = heldSeats.reduce(
      (sum, seat) => sum.add(seat.price),
      new Prisma.Decimal(0),
    );
    const booking = await transaction.booking.create({
      data: {
        userId,
        eventId,
        tickets: heldSeats.length,
        totalPrice,
        status: "confirmed",
      },
    });

    await transaction.bookingSeat.createMany({
      data: heldSeats.map((seat) => ({
        bookingId: booking.id,
        eventSeatId: seat.id,
        priceSnapshot: seat.price,
        status: "confirmed",
      })),
    });

    const sold = await transaction.eventSeat.updateMany({
      where: {
        id: { in: eventSeatIds },
        eventId,
        status: "HELD",
        holdUserId: userId,
        holdExpiresAt: { gt: now },
      },
      data: {
        status: "SOLD",
        holdUserId: null,
        holdExpiresAt: null,
      },
    });
    if (sold.count !== eventSeatIds.length) {
      throw createAppError(
        409,
        "One or more holds changed during confirmation",
        "SEATS_UNAVAILABLE",
      );
    }

    await transaction.event.update({
      where: { id: eventId },
      data: {
        seatsAvailable: {
          decrement: eventSeatIds.length,
        },
      },
    });

      return booking;
    },
  );
  emitRealtime(eventId, "seat:sold", {
    eventSeatIds,
    userId,
  });
  emitRealtime(eventId, "event:availability-updated", {
    eventId,
  });
  return createdBooking;
}

export async function bookTicketsRepository(
  userId: string,
  eventId: string,
  tickets: number,
  now: Date,
) {
  const createdBooking = await getDb().$transaction(
    async (transaction): Promise<unknown> => {
    const event = await transaction.event.findUnique({
      where: { id: eventId },
      select: {
        id: true,
        dateTime: true,
        seatsAvailable: true,
        price: true,
      },
    });
    if (!event) {
      throw createAppError(404, "Event not found", "EVENT_NOT_FOUND");
    }
    if (event.dateTime <= now) {
      throw createAppError(
        409,
        "Event has already started",
        "EVENT_ALREADY_STARTED",
      );
    }
    if (event.seatsAvailable < tickets) {
      throw createAppError(
        422,
        "Not enough seats available",
        "NOT_ENOUGH_SEATS",
      );
    }

    const updated = await transaction.event.updateMany({
      where: {
        id: eventId,
        dateTime: { gt: now },
        seatsAvailable: { gte: tickets },
      },
      data: { seatsAvailable: { decrement: tickets } },
    });
    if (updated.count !== 1) {
      throw createAppError(
        422,
        "Seats changed; please retry",
        "NOT_ENOUGH_SEATS",
      );
    }

      return transaction.booking.create({
        data: {
          userId,
          eventId,
          tickets,
          totalPrice: new Prisma.Decimal(event.price).mul(tickets),
          status: "confirmed",
        },
      });
    },
  );
  emitRealtime(eventId, "event:availability-updated", {
    eventId,
  });
  return createdBooking;
}

export async function findBookingsByUser(userId: string) {
  return getDb().booking.findMany({
    where: { userId },
    include: {
      event: {
        include: {
          venueDetails: true,
        },
      },
      bookingSeats: {
        include: {
          eventSeat: {
            include: {
              seat: {
                include: {
                  section: true,
                },
              },
            },
          },
        },
      },
    },
    orderBy: { bookedAt: "desc" },
  });
}

export async function findBookingById(bookingId: string) {
  return getDb().booking.findUnique({
    where: { id: bookingId },
    include: {
      event: {
        include: {
          venueDetails: true,
          layout: true,
        },
      },
      bookingSeats: {
        include: {
          eventSeat: {
            include: {
              seat: {
                include: {
                  section: true,
                },
              },
            },
          },
        },
      },
    },
  });
}

export async function findAllBookings() {
  return getDb().booking.findMany({
    include: {
      user: {
        select: {
          id: true,
          email: true,
        },
      },
      event: true,
    },
    orderBy: { bookedAt: "desc" },
  });
}

export async function findEventBookings(eventId: string) {
  return getDb().booking.findMany({
    where: { eventId },
    include: {
      user: {
        select: {
          id: true,
          email: true,
        },
      },
      bookingSeats: true,
    },
    orderBy: { bookedAt: "desc" },
  });
}

export async function findBookingForCancellation(
  bookingId: string,
): Promise<BookingForCancellation | null> {
  return getDb().booking.findUnique({
    where: { id: bookingId },
    select: {
      id: true,
      userId: true,
      eventId: true,
      tickets: true,
      status: true,
      event: {
        select: {
          dateTime: true,
        },
      },
    },
  });
}

export async function cancelBookingRepository(
  bookingId: string,
  eventId: string,
  tickets: number,
  eventSeatIds?: string[],
) {
  const cancelledBooking = await getDb().$transaction(async (transaction) => {
    const cancelled = await transaction.booking.updateMany({
      where: {
        id: bookingId,
        status: "confirmed",
      },
      data: { status: "cancelled" },
    });
    if (cancelled.count !== 1) {
      throw createAppError(
        409,
        "Booking is already cancelled",
        "BOOKING_ALREADY_CANCELLED",
      );
    }

    if (eventSeatIds && eventSeatIds.length > 0) {
      await transaction.bookingSeat.updateMany({
        where: {
          bookingId,
          status: "confirmed",
        },
        data: { status: "cancelled" },
      });
      const released = await transaction.eventSeat.updateMany({
        where: {
          id: { in: eventSeatIds },
          eventId,
          status: "SOLD",
        },
        data: {
          status: "AVAILABLE",
          holdUserId: null,
          holdExpiresAt: null,
        },
      });
      if (released.count !== eventSeatIds.length) {
        throw createAppError(
          409,
          "Seat state changed during cancellation",
          "SEATS_UNAVAILABLE",
        );
      }
    }

    await transaction.event.update({
      where: { id: eventId },
      data: { seatsAvailable: { increment: tickets } },
    });

    return transaction.booking.findUnique({
      where: { id: bookingId },
    });
  });
  emitRealtime(eventId, "seat:released", {
    eventSeatIds,
  });
  emitRealtime(eventId, "event:availability-updated", {
    eventId,
  });
  return cancelledBooking;
}
