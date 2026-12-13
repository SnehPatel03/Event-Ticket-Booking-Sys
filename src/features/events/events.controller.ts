import type { RequestHandler } from "express";

import type { AuthenticatedRequest } from "../../shared/middleware/authenticate.js";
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
  delete(code: string): Promise<void>;
  addSeats(code: string, seats: number): Promise<unknown>;
  book(code: string, userId: string, tickets: number): Promise<unknown>;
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
    await service.delete(getPathParam(request.params.id));
    response.status(204).send();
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

export function bookEventController(service: EventService): RequestHandler {
  return async (request, response) => {
    const user = (request as AuthenticatedRequest).user;
    const booking = await service.book(
      getPathParam(request.params.id),
      user.id,
      request.body.tickets,
    );
    response.status(201).json({ booking });
  };
}
