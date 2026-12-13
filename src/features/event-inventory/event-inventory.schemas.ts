import { z } from "zod";

const sectionPriceSchema = z.object({
  sectionId: z.uuid(),
  price: z.number().nonnegative(),
});

export const seatInventorySchema = z.object({
  prices: z.array(sectionPriceSchema).min(1),
});

export const eventIdParamSchema = z.object({
  eventId: z.uuid(),
});
