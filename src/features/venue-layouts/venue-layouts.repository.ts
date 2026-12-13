import { Prisma } from "@prisma/client";

import { getDb } from "../../db/client.js";
import { createAppError } from "../../shared/errors/app-error.js";

export interface VenueLayoutInput {
  venueId: string;
  name: string;
  modelUrl: string;
  cameraPosition?: Prisma.InputJsonValue;
  cameraTarget?: Prisma.InputJsonValue;
}

export async function findVenueLayouts(venueId: string) {
  return getDb().venueLayout.findMany({
    where: { venueId },
    orderBy: { createdAt: "asc" },
  });
}

export async function findVenueLayout(layoutId: string) {
  const layout = await getDb().venueLayout.findUnique({
    where: { id: layoutId },
  });
  if (!layout) {
    throw createAppError(
      404,
      "Venue layout not found",
      "LAYOUT_NOT_FOUND",
    );
  }
  return layout;
}

export async function createVenueLayout(input: VenueLayoutInput) {
  return getDb().venueLayout.create({
    data: input,
  });
}
