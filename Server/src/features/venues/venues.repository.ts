import { getDb } from "../../db/client.js";
import { createAppError } from "../../shared/errors/app-error.js";
import { isPrismaRequestError } from "../../shared/prisma-errors.js";

export interface VenueInput {
  name: string;
  address: string;
  city: string;
  country: string;
}

export interface VenueUpdate {
  name?: string;
  address?: string;
  city?: string;
  country?: string;
}

export async function findVenues() {
  return getDb().venue.findMany({
    orderBy: { name: "asc" },
  });
}

export async function findVenueById(id: string) {
  const venue = await getDb().venue.findUnique({
    where: { id },
  });
  if (!venue) {
    throw createAppError(404, "Venue not found", "VENUE_NOT_FOUND");
  }
  return venue;
}

export async function createVenue(input: VenueInput) {
  return getDb().venue.create({
    data: input,
  });
}

export async function updateVenue(id: string, input: VenueUpdate) {
  try {
    return await getDb().venue.update({
      where: { id },
      data: input,
    });
  } catch (error) {
    if (isPrismaRequestError(error) && error.code === "P2025") {
      throw createAppError(404, "Venue not found", "VENUE_NOT_FOUND");
    }
    throw error;
  }
}
