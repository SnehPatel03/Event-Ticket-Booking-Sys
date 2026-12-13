import type { RequestHandler } from "express";

import type { AuthenticatedRequest } from "../../shared/middleware/authenticate.js";
import { getPathParam } from "../../shared/http.js";

interface BookTicketsControllerService {
  bookTickets(
    userId: string,
    eventId: string,
    tickets?: number,
    eventSeatIds?: string[],
  ): Promise<unknown>;
}

interface MyBookingsControllerService {
  getMyBookings(userId: string): Promise<unknown>;
}

interface CancelBookingControllerService {
  cancelBooking(userId: string, bookingId: string): Promise<unknown>;
}

interface BookingDetailControllerService {
  getBooking(userId: string, bookingId: string): Promise<unknown>;
}

interface AdminBookingsControllerService {
  getAllBookings(): Promise<unknown>;
  getEventBookings(eventId: string): Promise<unknown>;
}

export function getBookingController(
  service: BookingDetailControllerService,
): RequestHandler {
  return async (request, response) => {
    const user = (request as AuthenticatedRequest).user;
    const booking = await service.getBooking(
      user.id,
      getPathParam(request.params.bookingId),
    );
    response.status(200).json({ booking });
  };
}

export function getAllBookingsController(
  service: AdminBookingsControllerService,
): RequestHandler {
  return async (_request, response) => {
    const bookings = await service.getAllBookings();
    response.status(200).json({ bookings });
  };
}

export function getEventBookingsController(
  service: AdminBookingsControllerService,
): RequestHandler {
  return async (request, response) => {
    const bookings = await service.getEventBookings(
      getPathParam(request.params.eventId),
    );
    response.status(200).json({ bookings });
  };
}

export function bookTicketsController(
  service: BookTicketsControllerService,
): RequestHandler {
  return async (request, response) => {
    const user = (request as AuthenticatedRequest).user;
    const booking = await service.bookTickets(
      user.id,
      getPathParam(
        request.params.eventId ?? request.params.id,
      ),
      request.body.tickets,
      request.body.eventSeatIds,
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
  service: MyBookingsControllerService,
): RequestHandler {
  return async (request, response) => {
    const user = (request as AuthenticatedRequest).user;
    const bookings = await service.getMyBookings(user.id);
    response.status(200).json({ bookings });
  };
}

export function cancelBookingController(
  service: CancelBookingControllerService,
): RequestHandler {
  return async (request, response) => {
    const user = (request as AuthenticatedRequest).user;
    const booking = await service.cancelBooking(
      user.id,
      getPathParam(
        request.params.bookingId ?? request.params.id,
      ),
    );
    response.status(200).json({ booking });
  };
}
