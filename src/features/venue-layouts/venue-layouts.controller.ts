import type { RequestHandler } from "express";

import { getPathParam } from "../../shared/http.js";

interface VenueLayoutService {
  list(venueId: string): Promise<unknown>;
  get(layoutId: string): Promise<unknown>;
  create(input: unknown): Promise<unknown>;
}

export function listVenueLayoutsController(
  service: VenueLayoutService,
): RequestHandler {
  return async (request, response) => {
    const layouts = await service.list(
      getPathParam(request.params.venueId),
    );
    response.status(200).json({ layouts });
  };
}

export function getVenueLayoutController(
  service: VenueLayoutService,
): RequestHandler {
  return async (request, response) => {
    const layout = await service.get(
      getPathParam(request.params.layoutId),
    );
    response.status(200).json({ layout });
  };
}

export function createVenueLayoutController(
  service: VenueLayoutService,
): RequestHandler {
  return async (request, response) => {
    const layout = await service.create({
      ...request.body,
      venueId: getPathParam(request.params.venueId),
    });
    response.status(201).json({ layout });
  };
}
