import { Prisma } from "@prisma/client";

import { getDb } from "../../db/client.js";
import { createAppError } from "../../shared/errors/app-error.js";

export async function findBookingsByUser(userId: string) {
  return getDb().booking.findMany({
    where: { userId },
    include: {
      event: {
        select: {
          code: true,
          title: true,
          venue: true,
          startsAt: true,
          endsAt: true,
        },
      },
    },
    orderBy: { createdAt: "desc" },
  });
}

export async function cancelBooking(bookingId: string, userId: string) {
  return getDb().$transaction(async (transaction) => {
    const booking = await transaction.booking.findUnique({
      where: { id: bookingId },
      select: {
        id: true,
        userId: true,
        eventCode: true,
        quantity: true,
        status: true,
      },
    });
    if (!booking) {
      throw createAppError(404, "Booking not found", "BOOKING_NOT_FOUND");
    }
    if (booking.userId !== userId) {
      throw createAppError(403, "Forbidden", "FORBIDDEN");
    }
    if (booking.status === "cancelled") {
      throw createAppError(
        409,
        "Booking is already cancelled",
        "BOOKING_ALREADY_CANCELLED",
      );
    }

    const cancelled = await transaction.booking.update({
      where: { id: bookingId },
      data: { status: "cancelled" },
    });
    await transaction.event.update({
      where: { code: booking.eventCode },
      data: { availableSeats: { increment: booking.quantity } },
    });
    return cancelled;
  });
}
