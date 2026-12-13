import { z } from "zod";

export const idParamSchema = z.object({
  id: z.uuid(),
});

export const eventIdParamSchema = z.object({
  eventId: z.uuid(),
});

export const bookingIdParamSchema = z.object({
  bookingId: z.uuid(),
});

export const bookTicketsSchema = z.union(
  [
    z.object({
      tickets: z
        .number({
          error: "Tickets must be a whole number of at least 1",
        })
        .int("Tickets must be a whole number")
        .min(1, "Tickets must be at least 1"),
    }),
    z.object({
      eventSeatIds: z
        .array(z.uuid())
        .min(1)
        .max(6)
        .refine(
          (ids) => new Set(ids).size === ids.length,
          "Duplicate event seat IDs are not allowed",
        ),
    }),
  ],
  {
    error: "Tickets must be a whole number of at least 1",
  },
);
