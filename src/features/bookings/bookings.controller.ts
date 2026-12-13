import type { RequestHandler } from "express";

import type { AuthenticatedRequest } from "../../shared/middleware/authenticate.js";
import { getPathParam } from "../../shared/http.js";

interface BookingsControllerService {
  bookTickets(
    userId: string,
    eventId: string,
    tickets: number,
  ): Promise<unknown>;
  getMyBookings(userId: string): Promise<unknown>;
  cancelBooking(userId: string, bookingId: string): Promise<unknown>;
}

export function bookTicketsController(
  service: BookingsControllerService,
): RequestHandler {
  return async (request, response) => {
    const user = (request as AuthenticatedRequest).user;
    const booking = await service.bookTickets(
      user.id,
      getPathParam(request.params.id),
      request.body.tickets,
    );
    response.status(201).json({
      booking: serializeBooking(booking),
    });
  };
}

function serializeBooking(booking: unknown): unknown {
  if (
    typeof booking !== "object" ||
    booking === null ||
    !("totalPrice" in booking)
  ) {
    return booking;
  }
  return {
    ...booking,
    totalPrice: Number(booking.totalPrice),
  };
}

export function getMyBookingsController(
  service: BookingsControllerService,
): RequestHandler {
  return async (request, response) => {
    const user = (request as AuthenticatedRequest).user;
    const bookings = await service.getMyBookings(user.id);
    response.status(200).json({ bookings });
  };
}

export function cancelBookingController(
  service: BookingsControllerService,
): RequestHandler {
  return async (request, response) => {
    const user = (request as AuthenticatedRequest).user;
    const booking = await service.cancelBooking(
      user.id,
      getPathParam(request.params.id),
    );
    response.status(200).json({ booking });
  };
}
