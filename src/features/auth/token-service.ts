import jwt from "jsonwebtoken";

import type { AuthRole } from "./auth.repository.js";

export interface AuthTokenPayload {
  sub: string;
  role: AuthRole;
}

export interface TokenService {
  sign(payload: AuthTokenPayload): string;
  verify(token: string): AuthTokenPayload;
}

export class JwtTokenService implements TokenService {
  constructor(private readonly secret: string) {}

  sign(payload: AuthTokenPayload): string {
    return jwt.sign(payload, this.secret, { expiresIn: "1h" });
  }

  verify(token: string): AuthTokenPayload {
    const payload = jwt.verify(token, this.secret);
    if (
      typeof payload === "string" ||
      typeof payload.sub !== "string" ||
      (payload.role !== "user" && payload.role !== "admin")
    ) {
      throw new Error("Invalid token");
    }
    return { sub: payload.sub, role: payload.role };
  }
}
