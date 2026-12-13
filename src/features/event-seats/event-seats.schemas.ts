import { z } from "zod";

export const eventSeatParamsSchema = z.object({
  eventId: z.uuid(),
});

export const eventSeatIdParamsSchema = z.object({
  eventId: z.uuid(),
  eventSeatId: z.uuid(),
});

export const eventSeatQuerySchema = z.object({
  sectionId: z.uuid(),
});
