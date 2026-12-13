import { Router, type RequestHandler } from "express";

import {
  authenticate,
  requireRole,
} from "../../shared/middleware/authenticate.js";
import { validate } from "../../shared/middleware/validate.js";

import {
  createSectionController,
  listSectionsController,
} from "./sections.controller.js";
import {
  createSectionSchema,
  layoutIdParamSchema,
} from "./sections.schemas.js";
import { sectionService } from "./sections.service.js";

const handleList: RequestHandler =
  listSectionsController(sectionService);
const handleCreate: RequestHandler =
  createSectionController(sectionService);

export const layoutSectionsRouter = Router();
layoutSectionsRouter.use(authenticate);
layoutSectionsRouter.get(
  "/:layoutId/sections",
  validate(layoutIdParamSchema, "params"),
  handleList,
);
layoutSectionsRouter.post(
  "/:layoutId/sections",
  requireRole("admin"),
  validate(layoutIdParamSchema, "params"),
  validate(createSectionSchema),
  handleCreate,
);
