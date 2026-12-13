import { randomUUID } from "node:crypto";

import type { Clock } from "../../shared/clock.js";

import {
  addEventSeats,
  bookEvent,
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
  code: string,
  input: EventUpdate,
) {
  return updateEvent(code, input);
}

export async function deleteEventService(code: string) {
  await deleteEvent(code);
}

export async function addEventSeatsService(code: string, seats: number) {
  return addEventSeats(code, seats);
}

export async function bookEventService(
  code: string,
  userId: string,
  tickets: number,
  clock: Clock,
) {
  return bookEvent(code, userId, tickets, clock.now());
}
