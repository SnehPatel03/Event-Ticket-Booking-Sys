import type { RequestHandler } from "express";

import type { AuthenticatedRequest } from "../../shared/middleware/authenticate.js";
import { getPathParam } from "../../shared/http.js";

interface BookingService {
  list(userId: string): Promise<unknown>;
  cancel(bookingId: string, userId: string): Promise<unknown>;
}

export function myBookingsController(service: BookingService): RequestHandler {
  return async (request, response) => {
    const user = (request as AuthenticatedRequest).user;
    const bookings = await service.list(user.id);
    response.status(200).json({ bookings });
  };
}

export function cancelBookingController(
  service: BookingService,
): RequestHandler {
  return async (request, response) => {
    const user = (request as AuthenticatedRequest).user;
    const booking = await service.cancel(
      getPathParam(request.params.id),
      user.id,
    );
    response.status(200).json({ booking });
  };
}
