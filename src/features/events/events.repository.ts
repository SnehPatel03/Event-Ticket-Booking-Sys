import { Prisma } from "@prisma/client";

import { getDb } from "../../db/client.js";
import { createAppError } from "../../shared/errors/app-error.js";

export interface EventInput {
  code: string;
  title: string;
  description?: string;
  venue: string;
  category: string;
  startsAt: Date;
  endsAt: Date;
  price: number;
  availableSeats: number;
}

export interface EventUpdate {
  title?: string;
  description?: string;
  venue?: string;
  category?: string;
  startsAt?: Date;
  endsAt?: Date;
  price?: number;
  availableSeats?: number;
}

export interface EventSearch {
  name?: string;
  venue?: string;
  category?: string;
  from?: string;
  to?: string;
  minPrice?: number;
  maxPrice?: number;
}

export async function createEvent(input: EventInput) {
  return getDb().event.create({ data: input });
}

export async function findUpcomingEvents(now: Date) {
  return getDb().event.findMany({
    where: { startsAt: { gte: now } },
    orderBy: { startsAt: "asc" },
  });
}

export async function searchEvents(filters: EventSearch, now: Date) {
  const where: Prisma.EventWhereInput = {
    startsAt: {
      gte: filters.from ? new Date(filters.from) : now,
      lte: filters.to ? new Date(filters.to) : undefined,
    },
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
    orderBy: { startsAt: "asc" },
  });
}

export async function updateEvent(code: string, input: EventUpdate) {
  try {
    return await getDb().event.update({
      where: { code },
      data: input,
    });
  } catch (error) {
    if (
      error instanceof Prisma.PrismaClientKnownRequestError &&
      error.code === "P2025"
    ) {
      throw createAppError(404, "Event not found", "EVENT_NOT_FOUND");
    }
    throw error;
  }
}

export async function deleteEvent(code: string) {
  try {
    await getDb().event.delete({ where: { code } });
  } catch (error) {
    if (
      error instanceof Prisma.PrismaClientKnownRequestError &&
      error.code === "P2025"
    ) {
      throw createAppError(404, "Event not found", "EVENT_NOT_FOUND");
    }
    throw error;
  }
}

export async function addEventSeats(code: string, seats: number) {
  try {
    return await getDb().event.update({
      where: { code },
      data: { availableSeats: { increment: seats } },
    });
  } catch (error) {
    if (
      error instanceof Prisma.PrismaClientKnownRequestError &&
      error.code === "P2025"
    ) {
      throw createAppError(404, "Event not found", "EVENT_NOT_FOUND");
    }
    throw error;
  }
}

export async function bookEvent(
  eventCode: string,
  userId: string,
  tickets: number,
  now: Date,
) {
  return getDb().$transaction(async (transaction) => {
    const event = await transaction.event.findUnique({
      where: { code: eventCode },
      select: {
        code: true,
        startsAt: true,
        availableSeats: true,
      },
    });
    if (!event) {
      throw createAppError(404, "Event not found", "EVENT_NOT_FOUND");
    }
    if (event.startsAt <= now) {
      throw createAppError(
        409,
        "Event has already started",
        "EVENT_ALREADY_STARTED",
      );
    }
    if (event.availableSeats < tickets) {
      throw createAppError(
        409,
        "Not enough seats available",
        "NOT_ENOUGH_SEATS",
      );
    }

    const updated = await transaction.event.updateMany({
      where: {
        code: eventCode,
        startsAt: { gt: now },
        availableSeats: { gte: tickets },
      },
      data: { availableSeats: { decrement: tickets } },
    });
    if (updated.count !== 1) {
      throw createAppError(
        409,
        "Event seats changed; please retry",
        "SEATS_CHANGED",
      );
    }

    return transaction.booking.create({
      data: {
        userId,
        eventCode,
        quantity: tickets,
        status: "confirmed",
      },
    });
  });
}
