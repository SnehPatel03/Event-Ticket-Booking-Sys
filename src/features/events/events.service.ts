import { randomUUID } from "node:crypto";

import type { Clock } from "../../shared/clock.js";
import { createAppError } from "../../shared/errors/app-error.js";

import {
  addEventSeats,
  createEvent,
  deleteEvent,
  ensureBasicVenue,
  findUpcomingEvents,
  findAllEvents,
  findEventDetails,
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
  const venueId =
    input.venueId ?? (await ensureBasicVenue(input.venue));
  const event = await createEvent({
    ...input,
    eventCode: input.eventCode ?? generateEventCode(),
    venueId,
  });
  return toFlatEvent(event);
}

export async function getEventDetailsService(eventId: string) {
  const event = await findEventDetails(eventId);
  if (!event) {
    throw createAppError(404, "Event not found", "EVENT_NOT_FOUND");
  }
  const flat = toFlatEvent(event);
  const prices = event.eventSeats.map((seat: { price: unknown }) =>
    Number(seat.price),
  );
  return {
    ...flat,
    venueDetails: event.venueDetails,
    layout: event.layout,
    sections: event.layout?.sections ?? [],
    camera:
      event.layout
        ? {
            position: event.layout.cameraPosition,
            target: event.layout.cameraTarget,
          }
        : null,
    priceRange:
      prices.length > 0
        ? {
            min: Math.min(...prices),
            max: Math.max(...prices),
          }
        : {
            min: flat.ticketPrice,
            max: flat.ticketPrice,
          },
  };
}

export async function listUpcomingEvents(clock: Clock) {
  const events = await findUpcomingEvents(clock.now());
  return events.map(toFlatEvent);
}

export async function listAllEventsService() {
  const events = await findAllEvents();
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
  return { archived: await deleteEvent(id) };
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
