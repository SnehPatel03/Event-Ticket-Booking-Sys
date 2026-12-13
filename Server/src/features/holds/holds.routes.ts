import { Router, type RequestHandler } from "express";

import { systemClock } from "../../shared/clock.js";
import { authenticate } from "../../shared/middleware/authenticate.js";
import { validate } from "../../shared/middleware/validate.js";

import {
  createHoldController,
  getMyHoldsController,
  releaseHoldsController,
} from "./holds.controller.js";
import {
  createHoldSchema,
  holdEventParamsSchema,
} from "./holds.schemas.js";
import { createHoldsService } from "./holds.service.js";

const holdsService = createHoldsService(systemClock());
const handleCreate: RequestHandler =
  createHoldController(holdsService);
const handleRelease: RequestHandler =
  releaseHoldsController(holdsService);
const handleGetMine: RequestHandler =
  getMyHoldsController(holdsService);

export const holdsRouter = Router();
holdsRouter.use(authenticate);
holdsRouter.post(
  "/:eventId/holds",
  validate(holdEventParamsSchema, "params"),
  validate(createHoldSchema),
  handleCreate,
);
holdsRouter.delete(
  "/:eventId/holds",
  validate(holdEventParamsSchema, "params"),
  handleRelease,
);
holdsRouter.get(
  "/:eventId/holds/me",
  validate(holdEventParamsSchema, "params"),
  handleGetMine,
);
