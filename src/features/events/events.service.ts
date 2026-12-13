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

export async function createEventService(
  input: Omit<EventInput, "eventCode"> & { eventCode?: string },
) {
  const event = await createEvent({
    ...input,
    eventCode: input.eventCode ?? generateEventCode(),
  });
  return toFlatEvent(event);
}

export async function listUpcomingEvents(clock: Clock) {
  const events = await findUpcomingEvents(clock.now());
  return events.map(toFlatEvent);
}

export async function searchEventsService(
  filters: EventSearch,
  clock: Clock,
) {
  const events = await searchEvents(filters, clock.now());
  return events.map(toFlatEvent);
}

export async function updateEventService(
  id: string,
  input: EventUpdate,
) {
  const event = await updateEvent(id, input);
  return toFlatEvent(event);
}

export async function deleteEventService(id: string) {
  await deleteEvent(id);
}

export async function addEventSeatsService(id: string, seats: number) {
  const event = await addEventSeats(id, seats);
  return toFlatEvent(event);
}

function toFlatEvent(event: {
  id: string;
  code: string;
  title: string;
  description: string | null;
  venue: string;
  category: string;
  dateTime: Date;
  price: unknown;
  seatsAvailable: number;
  published: boolean;
  archived: boolean;
  createdAt: Date;
  updatedAt: Date;
}) {
  const ticketPrice = Number(event.price);
  return {
    ...event,
    eventCode: event.code,
    code: event.code,
    name: event.title,
    title: event.title,
    ticketPrice,
    price: ticketPrice,
    availableSeats: event.seatsAvailable,
  };
}
