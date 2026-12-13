import type { RequestHandler } from "express";

import { getPathParam } from "../../shared/http.js";

import type {
  EventInput,
  EventSearch,
  EventUpdate,
} from "./events.repository.js";

interface EventService {
  create(input: Omit<EventInput, "code">): Promise<unknown>;
  list(): Promise<unknown>;
  search(filters: EventSearch): Promise<unknown>;
  update(code: string, input: EventUpdate): Promise<unknown>;
  delete(code: string): Promise<{ archived: boolean }>;
  addSeats(code: string, seats: number): Promise<unknown>;
  getDetails(id: string): Promise<unknown>;
}

export function getEventController(service: EventService): RequestHandler {
  return async (request, response) => {
    const event = await service.getDetails(
      getPathParam(request.params.id),
    );
    response.status(200).json({ event });
  };
}

export function createEventController(service: EventService): RequestHandler {
  return async (request, response) => {
    const event = await service.create(request.body);
    response.status(201).json({ event });
  };
}

export function listEventsController(service: EventService): RequestHandler {
  return async (_request, response) => {
    const events = await service.list();
    response.status(200).json({ events });
  };
}

export function listAdminEventsController(service: {
  listAll(): Promise<unknown>;
}): RequestHandler {
  return async (_request, response) => {
    const events = await service.listAll();
    response.status(200).json({ events });
  };
}

export function searchEventsController(service: EventService): RequestHandler {
  return async (request, response) => {
    const events = await service.search(request.query as EventSearch);
    response.status(200).json({ events });
  };
}

export function updateEventController(service: EventService): RequestHandler {
  return async (request, response) => {
    const event = await service.update(
      getPathParam(request.params.id),
      request.body,
    );
    response.status(200).json({ event });
  };
}

export function deleteEventController(service: EventService): RequestHandler {
  return async (request, response) => {
    const result = await service.delete(getPathParam(request.params.id));
    response.status(200).json(result);
  };
}

export function addSeatsController(service: EventService): RequestHandler {
  return async (request, response) => {
    const event = await service.addSeats(
      getPathParam(request.params.id),
      request.body.seats,
    );
    response.status(200).json({ event });
  };
}

