import { Router, type RequestHandler } from "express";

import { systemClock } from "../../shared/clock.js";
import {
  authenticate,
  requireRole,
} from "../../shared/middleware/authenticate.js";
import { validate } from "../../shared/middleware/validate.js";

import {
  addSeatsController,
  createEventController,
  deleteEventController,
  getEventController,
  listEventsController,
  searchEventsController,
  updateEventController,
} from "./events.controller.js";
import {
  addSeatsSchema,
  createEventSchema,
  eventIdParamSchema,
  searchEventsSchema,
  updateEventSchema,
} from "./events.schemas.js";
import {
  addEventSeatsService,
  createEventService,
  deleteEventService,
  getEventDetailsService,
  listUpcomingEvents,
  searchEventsService,
  updateEventService,
} from "./events.service.js";

const clock = systemClock();
const eventService = {
  create: createEventService,
  list: () => listUpcomingEvents(clock),
  search: (filters: Parameters<typeof searchEventsService>[0]) =>
    searchEventsService(filters, clock),
  update: updateEventService,
  delete: deleteEventService,
  addSeats: addEventSeatsService,
  getDetails: getEventDetailsService,
};

const handleCreate = createEventController(eventService);
const handleList = listEventsController(eventService);
const handleSearch = searchEventsController(eventService);
const handleUpdate = updateEventController(eventService);
const handleDelete = deleteEventController(eventService);
const handleAddSeats = addSeatsController(eventService);
const handleGet = getEventController(eventService);

export const eventsRouter = Router();

eventsRouter.use(authenticate);
eventsRouter.post(
  "/",
  requireRole("admin"),
  validate(createEventSchema),
  handleCreate,
);
eventsRouter.get("/", handleList);
eventsRouter.get(
  "/search",
  validate(searchEventsSchema, "query"),
  handleSearch,
);
eventsRouter.get(
  "/:id",
  validate(eventIdParamSchema, "params"),
  handleGet,
);
eventsRouter.put(
  "/:id",
  requireRole("admin"),
  validate(updateEventSchema),
  handleUpdate,
);
eventsRouter.delete(
  "/:id",
  requireRole("admin"),
  handleDelete,
);
eventsRouter.post(
  "/:id/add-seats",
  requireRole("admin"),
  validate(addSeatsSchema),
  handleAddSeats,
);
