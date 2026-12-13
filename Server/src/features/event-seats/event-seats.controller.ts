import type { RequestHandler } from "express";

import { getPathParam } from "../../shared/http.js";

interface EventSeatService {
  list(eventId: string, sectionId: string): Promise<unknown>;
  get(eventId: string, eventSeatId: string): Promise<unknown>;
}

export function listEventSeatsController(
  service: EventSeatService,
): RequestHandler {
  return async (request, response) => {
    const seats = await service.list(
      getPathParam(request.params.eventId),
      request.query.sectionId as string,
    );
    response.status(200).json({ seats });
  };
}

export function getEventSeatController(
  service: EventSeatService,
): RequestHandler {
  return async (request, response) => {
    const seat = await service.get(
      getPathParam(request.params.eventId),
      getPathParam(request.params.eventSeatId),
    );
    response.status(200).json({ seat });
  };
}
