import { Prisma } from "@prisma/client";

import { getDb } from "../../db/client.js";

export interface SectionInput {
  layoutId: string;
  name: string;
  order: number;
  priceFrom?: number;
  cameraPosition?: Prisma.InputJsonValue;
  cameraTarget?: Prisma.InputJsonValue;
  layoutSpec?: Prisma.InputJsonValue;
}

export async function findSections(layoutId: string) {
  return getDb().section.findMany({
    where: { layoutId },
    orderBy: { order: "asc" },
  });
}

export async function createSection(input: SectionInput) {
  return getDb().section.create({
    data: input,
  });
}
