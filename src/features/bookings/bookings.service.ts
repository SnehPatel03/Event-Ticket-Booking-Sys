import type { Clock } from "../../shared/clock.js";
import { createAppError } from "../../shared/errors/app-error.js";

import type {
  BookingEvent,
  BookingForCancellation,
} from "./bookings.repository.js";

export interface BookingsRepository {
  findEventForBooking(eventId: string): Promise<BookingEvent | null>;
  bookTickets(
    userId: string,
    eventId: string,
    tickets: number,
    now: Date,
  ): Promise<unknown>;
  bookAssignedTickets(
    userId: string,
    eventId: string,
    eventSeatIds: string[],
    now: Date,
  ): Promise<unknown>;
  findBookingsByUser(userId: string): Promise<
    Array<{
      status: "confirmed" | "cancelled";
      event: { dateTime: Date };
      [key: string]: unknown;
    }>
  >;
  findBookingById(bookingId: string): Promise<
    { userId: string; [key: string]: unknown } | null
  >;
  findAllBookings(): Promise<unknown>;
  findEventBookings(eventId: string): Promise<unknown>;
  findBookingForCancellation(
    bookingId: string,
  ): Promise<BookingForCancellation | null>;
  cancelBooking(
    bookingId: string,
    eventId: string,
    tickets: number,
    eventSeatIds?: string[],
  ): Promise<unknown>;
}

export function createBookingsService(
  clock: Clock,
  repository: BookingsRepository,
) {
  return {
    async bookTickets(
      userId: string,
      eventId: string,
      tickets?: number,
      eventSeatIds?: string[],
    ) {
      if (
        eventSeatIds === undefined &&
        (!Number.isInteger(tickets) || (tickets ?? 0) < 1)
      ) {
        throw createAppError(
          400,
          "Tickets must be a whole number of at least 1",
          "VALIDATION_ERROR",
        );
      }

      const event = await repository.findEventForBooking(eventId);
      if (!event) {
        throw createAppError(404, "Event not found", "EVENT_NOT_FOUND");
      }
      if (event.dateTime <= clock.now()) {
        throw createAppError(
          422,
          "Event has already started",
          "EVENT_ALREADY_STARTED",
        );
      }
      if (event.seatingMode === "ASSIGNED") {
        if (!eventSeatIds) {
          throw createAppError(
            422,
            "This event uses assigned seating; send eventSeatIds",
            "ASSIGNED_SEATING_REQUIRED",
          );
        }
        return repository.bookAssignedTickets(
          userId,
          eventId,
          eventSeatIds,
          clock.now(),
        );
      }
      if (tickets === undefined) {
        throw createAppError(
          400,
          "Tickets must be a whole number of at least 1",
          "VALIDATION_ERROR",
        );
      }
      if (eventSeatIds) {
        throw createAppError(
          422,
          "This event uses general admission; send tickets",
          "GENERAL_ADMISSION_REQUIRED",
        );
      }
      return repository.bookTickets(
        userId,
        eventId,
        tickets,
        clock.now(),
      );
    },

    async getMyBookings(userId: string) {
      const bookings = await repository.findBookingsByUser(userId);
      const now = clock.now();
      return bookings.map((booking) => ({
        ...booking,
        reference: `VX-${String(booking.id).slice(0, 8).toUpperCase()}`,
        canCancel:
          booking.status === "confirmed" &&
          booking.event.dateTime > now,
      }));
    },

    async getBooking(userId: string, bookingId: string) {
      const booking = await repository.findBookingById(bookingId);
      if (!booking) {
        throw createAppError(
          404,
          "Booking not found",
          "BOOKING_NOT_FOUND",
        );
      }
      if (booking.userId !== userId) {
        throw createAppError(403, "Forbidden", "FORBIDDEN");
      }
      return booking;
    },

    async getAllBookings() {
      return repository.findAllBookings();
    },

    async getEventBookings(eventId: string) {
      return repository.findEventBookings(eventId);
    },

    async cancelBooking(userId: string, bookingId: string) {
      const booking =
        await repository.findBookingForCancellation(bookingId);
      if (!booking) {
        throw createAppError(
          404,
          "Booking not found",
          "BOOKING_NOT_FOUND",
        );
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
      if (booking.event.dateTime <= clock.now()) {
        throw createAppError(
          422,
          "Event has already started",
          "EVENT_ALREADY_STARTED",
        );
      }

      return repository.cancelBooking(
        bookingId,
        booking.eventId,
        booking.tickets,
        booking.bookingSeats?.map((seat) => seat.eventSeatId),
      );
    },
  };
}
