import { Router, type RequestHandler } from "express";

import { authenticate } from "../../shared/middleware/authenticate.js";

import {
  cancelBookingController,
  myBookingsController,
} from "./bookings.controller.js";
import {
  cancelMyBooking,
  getMyBookings,
} from "./bookings.service.js";

const bookingService = {
  list: getMyBookings,
  cancel: cancelMyBooking,
};

const handleMyBookings: RequestHandler =
  myBookingsController(bookingService);
const handleCancel: RequestHandler =
  cancelBookingController(bookingService);

export const bookingsRouter = Router();

bookingsRouter.use(authenticate);
bookingsRouter.get("/me", handleMyBookings);
bookingsRouter.post("/:id/cancel", handleCancel);
