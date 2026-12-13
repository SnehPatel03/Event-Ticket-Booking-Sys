import { Router, type RequestHandler } from "express";

import { systemClock } from "../../shared/clock.js";
import { authenticate } from "../../shared/middleware/authenticate.js";
import { validate } from "../../shared/middleware/validate.js";

import {
  bookTicketsController,
  cancelBookingController,
  getMyBookingsController,
} from "./bookings.controller.js";
import {
  bookTicketsRepository,
  cancelBookingRepository,
  findBookingForCancellation,
  findBookingsByUser,
  findEventForBooking,
} from "./bookings.repository.js";
import {
  bookTicketsSchema,
  idParamSchema,
} from "./bookings.schemas.js";
import { createBookingsService } from "./bookings.service.js";

const bookingService = createBookingsService(systemClock(), {
  findEventForBooking,
  bookTickets: bookTicketsRepository,
  findBookingsByUser,
  findBookingForCancellation,
  cancelBooking: cancelBookingRepository,
});

const handleBookTickets: RequestHandler =
  bookTicketsController(bookingService);
const handleGetMyBookings: RequestHandler =
  getMyBookingsController(bookingService);
const handleCancelBooking: RequestHandler =
  cancelBookingController(bookingService);

export const eventBookingsRouter = Router();
eventBookingsRouter.use(authenticate);
eventBookingsRouter.post(
  "/:id/book",
  validate(idParamSchema, "params"),
  validate(bookTicketsSchema),
  handleBookTickets,
);

export const bookingsRouter = Router();
bookingsRouter.use(authenticate);
bookingsRouter.get("/me", handleGetMyBookings);
bookingsRouter.post(
  "/:id/cancel",
  validate(idParamSchema, "params"),
  handleCancelBooking,
);
