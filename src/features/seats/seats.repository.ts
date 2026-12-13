import { Prisma } from "@prisma/client";

import { getDb } from "../../db/client.js";
import { createAppError } from "../../shared/errors/app-error.js";
import { isPrismaRequestError } from "../../shared/prisma-errors.js";

export interface PhysicalSeatInput {
  sectionId: string;
  row: string;
  number: string;
  posX: number;
  posY: number;
  posZ: number;
  rotation?: number;
  viewMetadata?: Prisma.InputJsonValue;
}

export async function findSeats(sectionId: string) {
  return getDb().physicalSeat.findMany({
    where: { sectionId },
    orderBy: [{ row: "asc" }, { number: "asc" }],
  });
}

export async function createSeats(input: PhysicalSeatInput[]) {
  try {
    return await getDb().physicalSeat.createMany({
      data: input,
      skipDuplicates: false,
    });
  } catch (error) {
    if (isPrismaRequestError(error) && error.code === "P2002") {
      throw createAppError(
        409,
        "Duplicate row and number in section",
        "DUPLICATE_SEAT",
      );
    }
    throw error;
  }
}
