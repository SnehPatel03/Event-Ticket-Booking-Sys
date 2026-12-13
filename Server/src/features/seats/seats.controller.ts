import type { RequestHandler } from "express";

import { getPathParam } from "../../shared/http.js";

interface SeatService {
  list(sectionId: string): Promise<unknown>;
  create(sectionId: string, seats: unknown[]): Promise<unknown>;
}

export function listSeatsController(service: SeatService): RequestHandler {
  return async (request, response) => {
    const seats = await service.list(
      getPathParam(request.params.sectionId),
    );
    response.status(200).json({ seats });
  };
}

export function createSeatsController(service: SeatService): RequestHandler {
  return async (request, response) => {
    const result = await service.create(
      getPathParam(request.params.sectionId),
      request.body.seats,
    );
    response.status(201).json({ result });
  };
}
