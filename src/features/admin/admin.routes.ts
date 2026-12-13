import { Router, type RequestHandler } from "express";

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
import { listAdminEventsController } from "../events/events.controller.js";
import { listAllEventsService } from "../events/events.service.js";
const bookingService = {
  getAllBookings: findAllBookings,
  getEventBookings: findEventBookings,
};

const handleAllBookings: RequestHandler =
  getAllBookingsController(bookingService);
const handleEventBookings: RequestHandler =
  getEventBookingsController(bookingService);

export const adminRouter = Router();
adminRouter.use(authenticate, requireRole("admin"));
adminRouter.get("/events", listAdminEventsController({ listAll: listAllEventsService }));
adminRouter.get("/bookings", handleAllBookings);
adminRouter.get(
  "/events/:eventId/bookings",
  validate(eventIdParamSchema, "params"),
  handleEventBookings,
);
