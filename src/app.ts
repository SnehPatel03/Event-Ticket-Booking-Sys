import express from "express";

import { authRouter } from "./features/auth/auth.routes.js";
import {
  bookingsRouter,
  eventBookingsRouter,
} from "./features/bookings/bookings.routes.js";
import { eventsRouter } from "./features/events/events.routes.js";
import { healthRouter } from "./features/health/health.routes.js";
import { venuesRouter } from "./features/venues/venues.routes.js";
import {
  errorHandler,
  notFoundHandler,
} from "./shared/middleware/error-handler.js";

export const app = express();

app.use(express.json());
app.use("/api/auth", authRouter);
app.use("/api/events", eventBookingsRouter);
app.use("/api/events", eventsRouter);
app.use("/api/bookings", bookingsRouter);
app.use("/api/venues", venuesRouter);
app.use("/health", healthRouter);
app.use(notFoundHandler);
app.use(errorHandler);
