import type { RequestHandler } from "express";

import type { AuthService } from "./auth.service.js";

export class AuthController {
  constructor(private readonly service: AuthService) {}

  register: RequestHandler = async (request, response) => {
    const result = await this.service.register(request.body);
    response.status(201).json(result);
  };

  login: RequestHandler = async (request, response) => {
    const result = await this.service.login(request.body);
    response.status(200).json(result);
  };
}
