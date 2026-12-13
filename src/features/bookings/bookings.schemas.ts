import { z } from "zod";

export const idParamSchema = z.object({
  id: z.uuid(),
});

export const bookTicketsSchema = z.object({
  tickets: z
    .number({
      error: "Tickets must be a whole number of at least 1",
    })
    .int("Tickets must be a whole number")
    .min(1, "Tickets must be at least 1"),
});
