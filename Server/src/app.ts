import express from "express";

import { authRouter } from "./features/auth/auth.routes.js";
import { adminRouter } from "./features/admin/admin.routes.js";
import {
  bookingsRouter,
  eventBookingsRouter,
} from "./features/bookings/bookings.routes.js";
import { eventsRouter } from "./features/events/events.routes.js";
import { eventSeatsRouter } from "./features/event-seats/event-seats.routes.js";
import { eventInventoryRouter } from "./features/event-inventory/event-inventory.routes.js";
import { healthRouter } from "./features/health/health.routes.js";
import { holdsRouter } from "./features/holds/holds.routes.js";
import { layoutSectionsRouter } from "./features/sections/sections.routes.js";
import { sectionSeatsRouter } from "./features/seats/seats.routes.js";
import {
  layoutsRouter,
  venueLayoutsRouter,
} from "./features/venue-layouts/venue-layouts.routes.js";
import { venuesRouter } from "./features/venues/venues.routes.js";
import {
  errorHandler,
  notFoundHandler,
} from "./shared/middleware/error-handler.js";

export const app = express();

const configuredOrigins = (process.env.CLIENT_ORIGINS ?? "http://localhost:5173")
  .split(",")
  .map((origin) => origin.trim())
  .filter(Boolean);

app.use((request, response, next) => {
  const origin = request.headers.origin;
  const isLocalDevelopmentOrigin =
    process.env.NODE_ENV !== "production" &&
    /^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(origin ?? "");

  if (origin && (configuredOrigins.includes(origin) || isLocalDevelopmentOrigin)) {
    response.setHeader("Access-Control-Allow-Origin", origin);
    response.vary("Origin");
    response.setHeader("Access-Control-Allow-Methods", "GET,POST,PUT,PATCH,DELETE,OPTIONS");
    response.setHeader("Access-Control-Allow-Headers", "Authorization,Content-Type");
    response.setHeader("Access-Control-Expose-Headers", "Date,X-Server-Time");
  }

  if (request.method === "OPTIONS") {
    response.status(204).end();
    return;
  }
  next();
});

app.use(express.json());
app.use("/api/auth", authRouter);
app.use("/api/admin", adminRouter);
app.use("/api/events", eventBookingsRouter);
app.use("/api/events", eventSeatsRouter);
app.use("/api/events", eventInventoryRouter);
app.use("/api/events", holdsRouter);
app.use("/api/events", eventsRouter);
app.use("/api/bookings", bookingsRouter);
app.use("/api/venues", venuesRouter);
app.use("/api/venues", venueLayoutsRouter);
app.use("/api/layouts", layoutsRouter);
app.use("/api/layouts", layoutSectionsRouter);
app.use("/api/sections", sectionSeatsRouter);
app.use("/health", healthRouter);
app.use(notFoundHandler);
app.use(errorHandler);
