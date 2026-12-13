import { Router, type RequestHandler } from "express";

import {
  authenticate,
  requireRole,
} from "../../shared/middleware/authenticate.js";
import { validate } from "../../shared/middleware/validate.js";

import {
  createVenueController,
  getVenueController,
  listVenuesController,
  updateVenueController,
} from "./venues.controller.js";
import {
  createVenueSchema,
  updateVenueSchema,
} from "./venues.schemas.js";
import { venueService } from "./venues.service.js";

const handleList: RequestHandler = listVenuesController(venueService);
const handleGet: RequestHandler = getVenueController(venueService);
const handleCreate: RequestHandler = createVenueController(venueService);
const handleUpdate: RequestHandler = updateVenueController(venueService);

export const venuesRouter = Router();

venuesRouter.use(authenticate);
venuesRouter.get("/", handleList);
venuesRouter.get("/:venueId", handleGet);
venuesRouter.post(
  "/",
  requireRole("admin"),
  validate(createVenueSchema),
  handleCreate,
);
venuesRouter.patch(
  "/:venueId",
  requireRole("admin"),
  validate(updateVenueSchema),
  handleUpdate,
);
