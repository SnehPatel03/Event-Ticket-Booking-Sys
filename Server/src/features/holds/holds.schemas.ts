import { z } from "zod";

export const holdEventParamsSchema = z.object({
  eventId: z.uuid(),
});

export const createHoldSchema = z.object({
  eventSeatIds: z.array(z.uuid()).min(1).max(6),
});
