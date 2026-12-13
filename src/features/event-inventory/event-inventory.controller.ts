import type { RequestHandler } from "express";

import { getPathParam } from "../../shared/http.js";

interface EventInventoryService {
  create(eventId: string, prices: unknown[]): Promise<unknown>;
  price(eventId: string, prices: unknown[]): Promise<unknown>;
}

export function createInventoryController(
  service: EventInventoryService,
): RequestHandler {
  return async (request, response) => {
    const result = await service.create(
      getPathParam(request.params.eventId),
      request.body.prices,
    );
    response.status(201).json({ result });
  };
}

export function updatePricingController(
  service: EventInventoryService,
): RequestHandler {
  return async (request, response) => {
    const result = await service.price(
      getPathParam(request.params.eventId),
      request.body.prices,
    );
    response.status(200).json({ result });
  };
}
