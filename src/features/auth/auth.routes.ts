import { Router } from "express";
import { rateLimit } from "express-rate-limit";

import { validateEnv } from "../../config/env.js";
import { validate } from "../../shared/middleware/validate.js";

import { AuthController } from "./auth.controller.js";
import { PrismaAuthRepository } from "./auth.repository.js";
import { loginSchema, registerSchema } from "./auth.schemas.js";
import { AuthService } from "./auth.service.js";
import { BcryptPasswordHasher } from "./password-hasher.js";
import { JwtTokenService } from "./token-service.js";

const env = validateEnv(process.env);
const repository = new PrismaAuthRepository();
const passwordHasher = new BcryptPasswordHasher();
const tokenService = new JwtTokenService(env.JWT_SECRET);
const service = new AuthService(repository, passwordHasher, tokenService);
const controller = new AuthController(service);

export const authRateLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 10,
  standardHeaders: "draft-8",
  legacyHeaders: false,
  message: {
    error: {
      code: "RATE_LIMIT_EXCEEDED",
      message: "Too many authentication requests",
    },
  },
});

export const authRouter = Router();

authRouter.post(
  "/register",
  authRateLimiter,
  validate(registerSchema),
  controller.register,
);
authRouter.post(
  "/login",
  authRateLimiter,
  validate(loginSchema),
  controller.login,
);
