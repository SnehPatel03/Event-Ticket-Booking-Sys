import { Router, type RequestHandler } from "express";

import {
  authenticate,
  requireRole,
} from "../../shared/middleware/authenticate.js";
import { validate } from "../../shared/middleware/validate.js";

import {
  createVenueLayoutController,
  getVenueLayoutController,
  listVenueLayoutsController,
} from "./venue-layouts.controller.js";
import {
  createVenueLayoutSchema,
  layoutIdParamSchema,
  venueLayoutIdParamSchema,
} from "./venue-layouts.schemas.js";
import { venueLayoutService } from "./venue-layouts.service.js";

const handleList: RequestHandler =
  listVenueLayoutsController(venueLayoutService);
const handleGet: RequestHandler =
  getVenueLayoutController(venueLayoutService);
const handleCreate: RequestHandler =
  createVenueLayoutController(venueLayoutService);

export const venueLayoutsRouter = Router();
venueLayoutsRouter.use(authenticate);
venueLayoutsRouter.get(
  "/:venueId/layouts",
  validate(venueLayoutIdParamSchema, "params"),
  handleList,
);
venueLayoutsRouter.post(
  "/:venueId/layouts",
  requireRole("admin"),
  validate(venueLayoutIdParamSchema, "params"),
  validate(createVenueLayoutSchema),
  handleCreate,
);

export const layoutsRouter = Router();
layoutsRouter.use(authenticate);
layoutsRouter.get(
  "/:layoutId",
  validate(layoutIdParamSchema, "params"),
  handleGet,
);
