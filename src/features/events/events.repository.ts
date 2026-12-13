import { Prisma } from "@prisma/client";

import { getDb } from "../../db/client.js";
import { createAppError } from "../../shared/errors/app-error.js";

export interface EventInput {
  code: string;
  title: string;
  description?: string;
  venue: string;
  category: string;
  dateTime: Date;
  price: number;
  seatsAvailable: number;
}

export interface EventUpdate {
  title?: string;
  description?: string;
  venue?: string;
  category?: string;
  dateTime?: Date;
  price?: number;
  seatsAvailable?: number;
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
    where: { dateTime: { gte: now } },
    orderBy: { dateTime: "asc" },
  });
}

export async function searchEvents(filters: EventSearch, now: Date) {
  const where: Prisma.EventWhereInput = {
    dateTime: {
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
    orderBy: { dateTime: "asc" },
  });
}

export async function updateEvent(id: string, input: EventUpdate) {
  try {
    return await getDb().event.update({
      where: { id },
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

export async function deleteEvent(id: string) {
  try {
    await getDb().event.delete({ where: { id } });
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

export async function addEventSeats(id: string, seats: number) {
  try {
    return await getDb().event.update({
      where: { id },
      data: { seatsAvailable: { increment: seats } },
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

