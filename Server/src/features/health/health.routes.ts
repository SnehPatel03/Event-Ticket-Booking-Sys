import { Router } from "express";

import { healthController } from "./health.controller.js";
import { getHealthStatus } from "./health.repository.js";
import { getHealth } from "./health.service.js";

export const healthRouter = Router();

healthRouter.get("/", healthController(() => getHealth(getHealthStatus)));
