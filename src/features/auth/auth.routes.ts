import { Router, type RequestHandler } from "express";
import { rateLimit } from "express-rate-limit";

import { validateEnv } from "../../config/env.js";
import { validate } from "../../shared/middleware/validate.js";

import { AuthController } from "./auth.controller.js";
import { PrismaAuthRepository } from "./auth.repository.js";
import { loginSchema, registerSchema } from "./auth.schemas.js";
import { AuthService } from "./auth.service.js";
import { BcryptPasswordHasher } from "./password-hasher.js";
import { JwtTokenService } from "./token-service.js";

let controller: AuthController | undefined;

function getController(): AuthController {
  if (!controller) {
    const env = validateEnv(process.env);
    const repository = new PrismaAuthRepository();
    const passwordHasher = new BcryptPasswordHasher();
    const tokenService = new JwtTokenService(env.JWT_SECRET);
    const service = new AuthService(repository, passwordHasher, tokenService);
    controller = new AuthController(service);
  }
  return controller;
}

const registerHandler: RequestHandler = (request, response, next) =>
  getController().register(request, response, next);
const loginHandler: RequestHandler = (request, response, next) =>
  getController().login(request, response, next);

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
  registerHandler,
);
authRouter.post(
  "/login",
  authRateLimiter,
  validate(loginSchema),
  loginHandler,
);
