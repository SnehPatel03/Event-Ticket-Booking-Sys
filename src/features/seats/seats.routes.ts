import { Router, type RequestHandler } from "express";

import {
  authenticate,
  requireRole,
} from "../../shared/middleware/authenticate.js";
import { validate } from "../../shared/middleware/validate.js";

import {
  createSeatsController,
  listSeatsController,
} from "./seats.controller.js";
import {
  createSeatsSchema,
  sectionIdParamSchema,
} from "./seats.schemas.js";
import { seatService } from "./seats.service.js";

const handleList: RequestHandler = listSeatsController(seatService);
const handleCreate: RequestHandler = createSeatsController(seatService);

export const sectionSeatsRouter = Router();
sectionSeatsRouter.use(authenticate);
sectionSeatsRouter.get(
  "/:sectionId/seats",
  validate(sectionIdParamSchema, "params"),
  handleList,
);
sectionSeatsRouter.post(
  "/:sectionId/seats",
  requireRole("admin"),
  validate(sectionIdParamSchema, "params"),
  validate(createSeatsSchema),
  handleCreate,
);
