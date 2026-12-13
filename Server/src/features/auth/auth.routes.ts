import { Router, type RequestHandler } from "express";
import { rateLimit } from "express-rate-limit";

import { validateEnv } from "../../config/env.js";
import { validate } from "../../shared/middleware/validate.js";

import { loginController, registerController } from "./auth.controller.js";
import {
  createAuthUser,
  findAuthUserByEmail,
} from "./auth.repository.js";
import { loginSchema, registerSchema } from "./auth.schemas.js";
import { loginUser, registerUser } from "./auth.service.js";
import { comparePassword, hashPassword } from "./password-hasher.js";
import { signToken } from "./token-service.js";

let registerHandler: RequestHandler | undefined;
let loginHandler: RequestHandler | undefined;

function getHandlers(): {
  register: RequestHandler;
  login: RequestHandler;
} {
  if (!registerHandler || !loginHandler) {
    const env = validateEnv(process.env);
    const dependencies = {
      findByEmail: findAuthUserByEmail,
      create: createAuthUser,
      hashPassword,
      comparePassword,
      signToken: (payload: { sub: string; role: "user" | "admin" }) =>
        signToken(env.JWT_SECRET, payload),
    };
    registerHandler = registerController({
      register: (input) => registerUser(dependencies, input),
      login: (input) => loginUser(dependencies, input),
    });
    loginHandler = loginController({
      register: (input) => registerUser(dependencies, input),
      login: (input) => loginUser(dependencies, input),
    });
  }
  return { register: registerHandler, login: loginHandler };
}

const handleRegister: RequestHandler = (request, response, next) =>
  getHandlers().register(request, response, next);
const handleLogin: RequestHandler = (request, response, next) =>
  getHandlers().login(request, response, next);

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
  handleRegister,
);
authRouter.post(
  "/login",
  authRateLimiter,
  validate(loginSchema),
  handleLogin,
);
