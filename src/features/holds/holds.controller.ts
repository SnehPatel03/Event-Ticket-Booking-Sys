import type { RequestHandler } from "express";

import type { AuthenticatedRequest } from "../../shared/middleware/authenticate.js";
import { getPathParam } from "../../shared/http.js";

interface HoldsService {
  create(
    eventId: string,
    userId: string,
    eventSeatIds: string[],
  ): Promise<unknown>;
  release(eventId: string, userId: string): Promise<unknown>;
  getMine(eventId: string, userId: string): Promise<unknown>;
}

export function createHoldController(service: HoldsService): RequestHandler {
  return async (request, response) => {
    const user = (request as AuthenticatedRequest).user;
    const holds = await service.create(
      getPathParam(request.params.eventId),
      user.id,
      request.body.eventSeatIds,
    );
    response.status(201).json({ holds });
  };
}

export function releaseHoldsController(
  service: HoldsService,
): RequestHandler {
  return async (request, response) => {
    const user = (request as AuthenticatedRequest).user;
    await service.release(
      getPathParam(request.params.eventId),
      user.id,
    );
    response.status(204).send();
  };
}

export function getMyHoldsController(
  service: HoldsService,
): RequestHandler {
  return async (request, response) => {
    const user = (request as AuthenticatedRequest).user;
    const holds = await service.getMine(
      getPathParam(request.params.eventId),
      user.id,
    );
    response.status(200).json({ holds });
  };
}
