import { Prisma } from "@prisma/client";

import { getDb } from "../../db/client.js";
import { emitRealtime } from "../../realtime/realtime.js";

export interface SectionPrice {
  sectionId: string;
  price: number;
}

export async function createEventSeatInventory(
  eventId: string,
  prices: SectionPrice[],
) {
  const rows = Prisma.join(
    prices.map(
      (item) =>
        Prisma.sql`(${item.sectionId}::uuid, ${item.price}::numeric)`,
    ),
  );
  const result = await getDb().$executeRaw(
    Prisma.sql`
      INSERT INTO event_seats (
        id,
        event_id,
        seat_id,
        status,
        price
      )
      SELECT
        gen_random_uuid(),
        ${eventId}::uuid,
        ps.id,
        'AVAILABLE',
        p.price
      FROM physical_seats ps
      JOIN sections s ON s.id = ps.section_id
      JOIN (VALUES ${rows}) AS p(section_id, price)
        ON p.section_id = s.id
      ON CONFLICT (event_id, seat_id) DO NOTHING
    `,
  );
  emitRealtime(eventId, "event:availability-updated", {
    eventId,
  });
  return result;
}

export async function updateEventSeatPricing(
  eventId: string,
  prices: SectionPrice[],
) {
  const result = await getDb().$transaction(
    prices.map((item) =>
      getDb().eventSeat.updateMany({
        where: {
          eventId,
          status: "AVAILABLE",
          seat: {
            sectionId: item.sectionId,
          },
        },
        data: {
          price: item.price,
        },
      }),
    ),
  );
  emitRealtime(eventId, "event:availability-updated", {
    eventId,
  });
  return result;
}
