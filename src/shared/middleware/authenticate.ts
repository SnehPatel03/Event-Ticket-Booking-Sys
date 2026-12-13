import type { Request, RequestHandler } from "express";

import { validateEnv } from "../../config/env.js";
import { getDb } from "../../db/client.js";
import { verifyToken } from "../../features/auth/token-service.js";
import { createAppError } from "../errors/app-error.js";

export interface AuthenticatedUser {
  id: string;
  role: "user" | "admin";
}

export type AuthenticatedRequest = Request & {
  user: AuthenticatedUser;
};

export const authenticate: RequestHandler = async (
  request,
  _response,
  next,
) => {
  const header = request.header("authorization");
  if (!header?.startsWith("Bearer ")) {
    next(createAppError(401, "Authentication required", "UNAUTHORIZED"));
    return;
  }

  let payload;
  try {
    payload = verifyToken(validateEnv(process.env).JWT_SECRET, header.slice(7));
  } catch {
    next(createAppError(401, "Authentication required", "UNAUTHORIZED"));
    return;
  }

  try {
    const user = await getDb().user.findUnique({
      where: { id: payload.sub },
      select: { id: true, role: true },
    });
    if (!user) {
      next(createAppError(401, "Authentication required", "UNAUTHORIZED"));
      return;
    }

    (request as AuthenticatedRequest).user = {
      id: user.id,
      role: user.role,
    };
    next();
  } catch (error) {
    next(error);
  }
};

export function requireRole(role: "user" | "admin"): RequestHandler {
  return (request, _response, next) => {
    const user = (request as AuthenticatedRequest).user;
    if (!user) {
      next(createAppError(401, "Authentication required", "UNAUTHORIZED"));
      return;
    }
    if (user.role !== role) {
      next(createAppError(403, "Forbidden", "FORBIDDEN"));
      return;
    }
    next();
  };
}
