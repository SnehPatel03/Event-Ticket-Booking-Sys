import { z } from "zod";

const cameraSchema = z.record(z.string(), z.unknown());

export const createSectionSchema = z.object({
  name: z.string().trim().min(1).max(255),
  order: z.number().int().nonnegative(),
  priceFrom: z.number().positive().optional(),
  cameraPosition: cameraSchema.optional(),
  cameraTarget: cameraSchema.optional(),
  layoutSpec: z
    .object({
      tier: z.number().int().min(0).max(4),
      rows: z.number().int().min(1).max(60),
      seatsPerRow: z.number().int().min(1).max(60),
      seatCount: z.number().int().min(1).max(3600),
      radiusScale: z.number().min(0.5).max(5),
    })
    .optional(),
});

export const layoutIdParamSchema = z.object({
  layoutId: z.uuid(),
});

export const sectionIdParamSchema = z.object({
  sectionId: z.uuid(),
});
