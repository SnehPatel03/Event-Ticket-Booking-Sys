import { Router, type RequestHandler } from "express";

import {
  authenticate,
  requireRole,
} from "../../shared/middleware/authenticate.js";
import { validate } from "../../shared/middleware/validate.js";

import {
  createInventoryController,
  updatePricingController,
} from "./event-inventory.controller.js";
import {
  eventIdParamSchema,
  seatInventorySchema,
} from "./event-inventory.schemas.js";
import { eventInventoryService } from "./event-inventory.service.js";

const handleInventory: RequestHandler =
  createInventoryController(eventInventoryService);
const handlePricing: RequestHandler =
  updatePricingController(eventInventoryService);

export const eventInventoryRouter = Router();
eventInventoryRouter.use(authenticate);
eventInventoryRouter.post(
  "/:eventId/seat-inventory",
  requireRole("admin"),
  validate(eventIdParamSchema, "params"),
  validate(seatInventorySchema),
  handleInventory,
);
eventInventoryRouter.patch(
  "/:eventId/seat-pricing",
  requireRole("admin"),
  validate(eventIdParamSchema, "params"),
  validate(seatInventorySchema),
  handlePricing,
);
