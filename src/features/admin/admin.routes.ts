import { Router, type RequestHandler } from "express";

import { systemClock } from "../../shared/clock.js";
import {
  authenticate,
  requireRole,
} from "../../shared/middleware/authenticate.js";
import { validate } from "../../shared/middleware/validate.js";

import {
  getAllBookingsController,
  getEventBookingsController,
} from "../bookings/bookings.controller.js";
import {
  findAllBookings,
  findEventBookings,
} from "../bookings/bookings.repository.js";
import { eventIdParamSchema } from "../bookings/bookings.schemas.js";
import { createBookingsService } from "../bookings/bookings.service.js";

const bookingService = createBookingsService(systemClock(), {
  findEventForBooking: async () => null,
  bookTickets: async () => undefined,
  bookAssignedTickets: async () => undefined,
  findBookingsByUser: async () => [],
  findBookingById: async () => null,
  findAllBookings,
  findEventBookings,
  findBookingForCancellation: async () => null,
  cancelBooking: async () => undefined,
});

const handleAllBookings: RequestHandler =
  getAllBookingsController(bookingService);
const handleEventBookings: RequestHandler =
  getEventBookingsController(bookingService);

export const adminRouter = Router();
adminRouter.use(authenticate, requireRole("admin"));
adminRouter.get("/bookings", handleAllBookings);
adminRouter.get(
  "/events/:eventId/bookings",
  validate(eventIdParamSchema, "params"),
  handleEventBookings,
);
