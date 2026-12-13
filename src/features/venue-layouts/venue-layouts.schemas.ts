import { z } from "zod";

const cameraSchema = z.record(z.string(), z.unknown());

export const createVenueLayoutSchema = z.object({
  name: z.string().trim().min(1).max(255),
  modelUrl: z.url(),
  cameraPosition: cameraSchema.optional(),
  cameraTarget: cameraSchema.optional(),
});

export const venueLayoutIdParamSchema = z.object({
  venueId: z.uuid(),
});

export const layoutIdParamSchema = z.object({
  layoutId: z.uuid(),
});
