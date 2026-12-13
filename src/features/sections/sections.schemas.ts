import { z } from "zod";

const cameraSchema = z.record(z.string(), z.unknown());

export const createSectionSchema = z.object({
  name: z.string().trim().min(1).max(255),
  order: z.number().int().nonnegative(),
  cameraPosition: cameraSchema.optional(),
  cameraTarget: cameraSchema.optional(),
});

export const layoutIdParamSchema = z.object({
  layoutId: z.uuid(),
});

export const sectionIdParamSchema = z.object({
  sectionId: z.uuid(),
});
