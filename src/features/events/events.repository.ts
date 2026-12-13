import { Prisma } from "@prisma/client";

import { getDb } from "../../db/client.js";
import { createAppError } from "../../shared/errors/app-error.js";
import { isPrismaRequestError } from "../../shared/prisma-errors.js";

export interface EventInput {
  eventCode: string;
  name: string;
  description?: string;
  venue: string;
  category: string;
  dateTime: Date;
  ticketPrice: number;
  seatsAvailable: number;
  venueId?: string;
  layoutId?: string;
  seatingMode?: "GENERAL_ADMISSION" | "ASSIGNED";
}

export interface EventUpdate {
  eventCode?: string;
  name?: string;
  description?: string;
  venue?: string;
  category?: string;
  dateTime?: Date;
  ticketPrice?: number;
  seatsAvailable?: number;
  venueId?: string;
  layoutId?: string;
  seatingMode?: "GENERAL_ADMISSION" | "ASSIGNED";
  published?: boolean;
}

export interface EventSearch {
  name?: string;
  venue?: string;
  category?: string;
  dateFrom?: string;
  dateTo?: string;
  minPrice?: number;
  maxPrice?: number;
}

export async function createEvent(input: EventInput) {
  try {
    return await getDb().event.create({
      data: toDatabaseEventCreate(input),
    });
  } catch (error) {
    if (isPrismaRequestError(error) && error.code === "P2002") {
      throw createAppError(
        409,
        "Event code already exists",
        "EVENT_CODE_CONFLICT",
      );
    }

    throw error;
  }
}

export async function ensureBasicVenue(name: string): Promise<string> {
  const existing = await getDb().venue.findFirst({
    where: { name },
    select: { id: true },
  });
  if (existing) {
    return existing.id;
  }
  const venue = await getDb().venue.create({
    data: {
      name,
      address: "Not provided",
      city: "Not provided",
      country: "Not provided",
    },
    select: { id: true },
  });
  return venue.id;
}

export async function findEventDetails(eventId: string) {
  return getDb().event.findUnique({
    where: { id: eventId },
    include: {
      venueDetails: true,
      layout: {
        include: {
          sections: {
            orderBy: { order: "asc" },
          },
        },
      },
      eventSeats: {
        select: {
          price: true,
        },
      },
    },
  });
}

export async function findUpcomingEvents(now: Date) {
  return getDb().event.findMany({
    where: {
      dateTime: { gte: now },
      published: true,
      archived: false,
    },
    orderBy: { dateTime: "asc" },
  });
}

export async function findAllEvents() {
  return getDb().event.findMany({
    orderBy: { dateTime: "asc" },
  });
}

export async function searchEvents(filters: EventSearch, now: Date) {
  const where: Prisma.EventWhereInput = {
    dateTime: {
      gte: filters.dateFrom ? new Date(filters.dateFrom) : now,
      lte: filters.dateTo ? new Date(filters.dateTo) : undefined,
    },
    published: true,
    archived: false,
  };
  if (filters.name) {
    where.title = { contains: filters.name, mode: "insensitive" };
  }
  if (filters.venue) {
    where.venue = { contains: filters.venue, mode: "insensitive" };
  }
  if (filters.category) {
    where.category = { equals: filters.category, mode: "insensitive" };
  }
  if (filters.minPrice !== undefined || filters.maxPrice !== undefined) {
    where.price = {
      gte: filters.minPrice,
      lte: filters.maxPrice,
    };
  }

  return getDb().event.findMany({
    where,
    orderBy: { dateTime: "asc" },
  });
}

export async function updateEvent(id: string, input: EventUpdate) {
  try {
    return await getDb().event.update({
      where: { id },
      data: toDatabaseEventUpdate(input),
    });
  } catch (error) {
    if (isPrismaRequestError(error) && error.code === "P2025") {
      throw createAppError(404, "Event not found", "EVENT_NOT_FOUND");
    }

    if (isPrismaRequestError(error) && error.code === "P2002") {
      throw createAppError(
        409,
        "Event code already exists",
        "EVENT_CODE_CONFLICT",
      );
    }
    throw error;
  }
}

export async function deleteEvent(id: string): Promise<boolean> {
  return getDb().$transaction(async (transaction) => {
    const bookingCount = await transaction.booking.count({
      where: { eventId: id },
    });
    if (bookingCount > 0) {
      await transaction.event.update({
        where: { id },
        data: { archived: true },
      });
      return true;
    }
    try {
      await transaction.event.delete({ where: { id } });
      return false;
    } catch (error) {
      if (isPrismaRequestError(error) && error.code === "P2025") {
        throw createAppError(404, "Event not found", "EVENT_NOT_FOUND");
      }
      throw error;
    }
  });
}

export async function addEventSeats(id: string, seats: number) {
  try {
    const event = await getDb().event.findUnique({
      where: { id },
      select: {
        id: true,
        seatingMode: true,
      },
    });
    if (!event) {
      throw createAppError(404, "Event not found", "EVENT_NOT_FOUND");
    }
    if (event.seatingMode === "ASSIGNED") {
      throw createAppError(
        422,
        "Assigned events do not support adding seats",
        "ASSIGNED_EVENT",
      );
    }
    return await getDb().event.update({
      where: { id },
      data: { seatsAvailable: { increment: seats } },
    });
  } catch (error) {
    if (isPrismaRequestError(error) && error.code === "P2025") {
      throw createAppError(404, "Event not found", "EVENT_NOT_FOUND");
    }
    throw error;
  }
}

function toDatabaseEventCreate(
  input: EventInput,
): Prisma.EventCreateInput {
  return {
    code: input.eventCode,
    title: input.name,
    description: input.description,
    venue: input.venue,
    category: input.category,
    dateTime: input.dateTime,
    price: input.ticketPrice,
    seatsAvailable: input.seatsAvailable,
    venueDetails: input.venueId
      ? { connect: { id: input.venueId } }
      : undefined,
    layout: input.layoutId
      ? { connect: { id: input.layoutId } }
      : undefined,
    seatingMode: input.seatingMode,
  };
}

function toDatabaseEventUpdate(
  input: EventUpdate,
): Prisma.EventUpdateInput {
  return {
    code: input.eventCode,
    title: input.name,
    description: input.description,
    venue: input.venue,
    category: input.category,
    dateTime: input.dateTime,
    price: input.ticketPrice,
    seatsAvailable: input.seatsAvailable,
    venueDetails: input.venueId
      ? { connect: { id: input.venueId } }
      : undefined,
    layout: input.layoutId
      ? { connect: { id: input.layoutId } }
      : undefined,
    seatingMode: input.seatingMode,
    published: input.published,
  };
}


