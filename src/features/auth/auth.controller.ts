import type { RequestHandler } from "express";

import type { AuthResult } from "./auth.service.js";

interface AuthControllerDependencies {
  register(input: {
    email: string;
    password: string;
  }): Promise<AuthResult>;
  login(input: {
    email: string;
    password: string;
  }): Promise<AuthResult>;
}

export function registerController(
  service: AuthControllerDependencies,
): RequestHandler {
  return async (request, response) => {
    const result = await service.register(request.body);
    response.status(201).json(result);
  };
}

export function loginController(
  service: AuthControllerDependencies,
): RequestHandler {
  return async (request, response) => {
    const result = await service.login(request.body);
    response.status(200).json(result);
  };
}
