import { Prisma } from "@prisma/client";

import { getDb } from "../../db/client.js";
import { createAppError } from "../../shared/errors/app-error.js";

export interface BookingEvent {
  id: string;
  dateTime: Date;
  seatsAvailable: number;
  price: number | Prisma.Decimal;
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
    },
  });
}

export async function bookTicketsRepository(
  userId: string,
  eventId: string,
  tickets: number,
  now: Date,
) {
  return getDb().$transaction(async (transaction) => {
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
  });
}

export async function findBookingsByUser(userId: string) {
  return getDb().booking.findMany({
    where: { userId },
    include: {
      event: {
        select: {
          id: true,
          code: true,
          title: true,
          venue: true,
          dateTime: true,
          price: true,
        },
      },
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
) {
  return getDb().$transaction(async (transaction) => {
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

    await transaction.event.update({
      where: { id: eventId },
      data: { seatsAvailable: { increment: tickets } },
    });

    return transaction.booking.findUnique({
      where: { id: bookingId },
    });
  });
}
