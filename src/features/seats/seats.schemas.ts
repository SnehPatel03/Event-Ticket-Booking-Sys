import { z } from "zod";

const seatSchema = z.object({
  row: z.string().trim().min(1).max(50),
  number: z.string().trim().min(1).max(50),
  posX: z.number(),
  posY: z.number(),
  posZ: z.number(),
  rotation: z.number().optional(),
  viewMetadata: z.record(z.string(), z.unknown()).optional(),
});

export const createSeatsSchema = z.object({
  seats: z.array(seatSchema).min(1).max(500),
});

export const sectionIdParamSchema = z.object({
  sectionId: z.uuid(),
});
