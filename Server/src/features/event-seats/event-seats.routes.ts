import { Router, type RequestHandler } from "express";

import { authenticate } from "../../shared/middleware/authenticate.js";
import { validate } from "../../shared/middleware/validate.js";

import {
  getEventSeatController,
  listEventSeatsController,
} from "./event-seats.controller.js";
import {
  eventSeatIdParamsSchema,
  eventSeatParamsSchema,
  eventSeatQuerySchema,
} from "./event-seats.schemas.js";
import { eventSeatService } from "./event-seats.service.js";

const handleList: RequestHandler =
  listEventSeatsController(eventSeatService);
const handleGet: RequestHandler =
  getEventSeatController(eventSeatService);

export const eventSeatsRouter = Router();
eventSeatsRouter.use(authenticate);
eventSeatsRouter.get(
  "/:eventId/seats",
  validate(eventSeatParamsSchema, "params"),
  validate(eventSeatQuerySchema, "query"),
  handleList,
);
eventSeatsRouter.get(
  "/:eventId/seats/:eventSeatId",
  validate(eventSeatIdParamsSchema, "params"),
  handleGet,
);
