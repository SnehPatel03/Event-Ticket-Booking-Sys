import type { RequestHandler } from "express";

import { getPathParam } from "../../shared/http.js";

interface VenueService {
  list(): Promise<unknown>;
  get(id: string): Promise<unknown>;
  create(input: unknown): Promise<unknown>;
  update(id: string, input: unknown): Promise<unknown>;
}

export function listVenuesController(service: VenueService): RequestHandler {
  return async (_request, response) => {
    const venues = await service.list();
    response.status(200).json({ venues });
  };
}

export function getVenueController(service: VenueService): RequestHandler {
  return async (request, response) => {
    const venue = await service.get(getPathParam(request.params.venueId));
    response.status(200).json({ venue });
  };
}

export function createVenueController(service: VenueService): RequestHandler {
  return async (request, response) => {
    const venue = await service.create(request.body);
    response.status(201).json({ venue });
  };
}

export function updateVenueController(service: VenueService): RequestHandler {
  return async (request, response) => {
    const venue = await service.update(
      getPathParam(request.params.venueId),
      request.body,
    );
    response.status(200).json({ venue });
  };
}
