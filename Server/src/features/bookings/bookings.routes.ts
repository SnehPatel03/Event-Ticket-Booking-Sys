import { Router, type RequestHandler } from "express";

import { systemClock } from "../../shared/clock.js";
import { authenticate } from "../../shared/middleware/authenticate.js";
import { validate } from "../../shared/middleware/validate.js";

import {
  bookTicketsController,
  cancelBookingController,
  getBookingController,
  getMyBookingsController,
} from "./bookings.controller.js";
import {
  bookTicketsRepository,
  bookAssignedTicketsRepository,
  cancelBookingRepository,
  findAllBookings,
  findBookingById,
  findBookingForCancellation,
  findBookingsByUser,
  findEventBookings,
  findEventForBooking,
} from "./bookings.repository.js";
import {
  bookTicketsSchema,
  bookingIdParamSchema,
  eventIdParamSchema,
  idParamSchema,
} from "./bookings.schemas.js";
import { createBookingsService } from "./bookings.service.js";

const bookingService = createBookingsService(systemClock(), {
  findEventForBooking,
  bookTickets: bookTicketsRepository,
  bookAssignedTickets: bookAssignedTicketsRepository,
  findBookingsByUser,
  findBookingById,
  findAllBookings,
  findEventBookings,
  findBookingForCancellation,
  cancelBooking: cancelBookingRepository,
});

const handleBookTickets: RequestHandler =
  bookTicketsController(bookingService);
const handleGetMyBookings: RequestHandler =
  getMyBookingsController(bookingService);
const handleCancelBooking: RequestHandler =
  cancelBookingController(bookingService);
const handleGetBooking: RequestHandler =
  getBookingController(bookingService);

export const eventBookingsRouter = Router();
eventBookingsRouter.use(authenticate);
eventBookingsRouter.post(
  "/:id/book",
  validate(idParamSchema, "params"),
  validate(bookTicketsSchema),
  handleBookTickets,
);
eventBookingsRouter.post(
  "/:eventId/bookings",
  validate(eventIdParamSchema, "params"),
  validate(bookTicketsSchema),
  handleBookTickets,
);

export const bookingsRouter = Router();
bookingsRouter.use(authenticate);
bookingsRouter.get("/me", handleGetMyBookings);
bookingsRouter.get(
  "/:bookingId",
  validate(bookingIdParamSchema, "params"),
  handleGetBooking,
);
bookingsRouter.post(
  "/:id/cancel",
  validate(idParamSchema, "params"),
  handleCancelBooking,
);
bookingsRouter.patch(
  "/:bookingId/cancel",
  validate(bookingIdParamSchema, "params"),
  handleCancelBooking,
);
