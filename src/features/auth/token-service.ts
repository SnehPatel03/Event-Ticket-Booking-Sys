import jwt from "jsonwebtoken";

import type { AuthRole } from "./auth.repository.js";

export interface AuthTokenPayload {
  sub: string;
  role: AuthRole;
}

export function signToken(secret: string, payload: AuthTokenPayload): string {
  return jwt.sign(payload, secret, { expiresIn: "1h" });
}

export function verifyToken(
  secret: string,
  token: string,
): AuthTokenPayload {
  const payload = jwt.verify(token, secret);
  if (
    typeof payload === "string" ||
    typeof payload.sub !== "string" ||
    (payload.role !== "user" && payload.role !== "admin")
  ) {
    throw new Error("Invalid token");
  }
  return { sub: payload.sub, role: payload.role };
}
