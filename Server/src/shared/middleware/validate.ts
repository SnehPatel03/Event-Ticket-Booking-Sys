import type { RequestHandler } from "express";
import type { ZodType } from "zod";

import { createAppError } from "../errors/app-error.js";

export function validate(
  schema: ZodType,
  source: "body" | "query" | "params" = "body",
): RequestHandler {
  return (request, _response, next) => {
    const result = schema.safeParse(request[source]);
    if (!result.success) {
      const message = result.error.issues[0]?.message ?? "Invalid request data";
      next(
        createAppError(
          400,
          message,
          "VALIDATION_ERROR",
          { issues: result.error.issues },
        ),
      );
      return;
    }
    if (source === "body") {
      request.body = result.data;
    } else if (source === "params") {
      Object.assign(request.params, result.data);
    } else {
      Object.assign(request.query, result.data);
    }
    next();
  };
}
