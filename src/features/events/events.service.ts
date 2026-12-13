import { randomUUID } from "node:crypto";

import type { Clock } from "../../shared/clock.js";

import {
  addEventSeats,
  createEvent,
  deleteEvent,
  findUpcomingEvents,
  searchEvents,
  updateEvent,
  type EventInput,
  type EventSearch,
  type EventUpdate,
} from "./events.repository.js";

export function generateEventCode(): string {
  return `EVT-${randomUUID().replaceAll("-", "").slice(0, 12).toUpperCase()}`;
}

export async function createEventService(input: Omit<EventInput, "code">) {
  return createEvent({
    ...input,
    code: generateEventCode(),
  });
}

export async function listUpcomingEvents(clock: Clock) {
  return findUpcomingEvents(clock.now());
}

export async function searchEventsService(
  filters: EventSearch,
  clock: Clock,
) {
  return searchEvents(filters, clock.now());
}

export async function updateEventService(
  id: string,
  input: EventUpdate,
) {
  return updateEvent(id, input);
}

export async function deleteEventService(id: string) {
  await deleteEvent(id);
}

export async function addEventSeatsService(id: string, seats: number) {
  return addEventSeats(id, seats);
}
