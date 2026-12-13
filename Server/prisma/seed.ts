import bcrypt from "bcryptjs";

import { validateAdminEnv } from "../src/config/env.js";
import { getDb } from "../src/db/client.js";

const DEMO_ADMIN_EMAIL = process.env.DEMO_ADMIN_EMAIL ?? "demo.admin@venux.test";
const DEMO_ADMIN_PASSWORD = process.env.DEMO_ADMIN_PASSWORD ?? "VenuXAdminDemo!2030";
const DEMO_USER_EMAIL = process.env.DEMO_USER_EMAIL ?? "demo.user@venux.test";
const DEMO_USER_PASSWORD = process.env.DEMO_USER_PASSWORD ?? "VenuXUserDemo!2030";

const STADIUM_NAME = "VenuX National Stadium";
const LAYOUT_NAME = "VenuX Stadium Demo Layout";
const DEMO_EVENT_CODE = "EVT-DEMO-STADIUM-2030";
const SECTION_NAMES = ["North Stand", "East Stand", "South Stand", "West Stand"];

function seatCoordinates(sectionOrder: number, tier: number, row: number, seat: number) {
  // Mirrors the current STADIUM blueprint and deterministic section sweep.
  const sectionsPerTier = 2;
  const tierOrder = sectionOrder - 1;
  const tierIndex = tierOrder < sectionsPerTier ? 0 : 1;
  const indexInTier = tierOrder % sectionsPerTier;
  const sweep = Math.PI * 2;
  const gap = 0.055;
  const step = sweep / sectionsPerTier;
  const angleStart = indexInTier * step + gap / 2;
  const angleEnd = (indexInTier + 1) * step - gap / 2;
  const angle = angleStart + ((seat + 0.5) / 14) * (angleEnd - angleStart);
  const blueprint = tierIndex === 0
    ? { radiusX: 21.5, radiusZ: 17.5, baseY: 1.6, rise: 0.55, depth: 0.9 }
    : { radiusX: 29.5, radiusZ: 25.5, baseY: 7.4, rise: 0.82, depth: 1.05 };
  const radiusX = blueprint.radiusX + row * blueprint.depth;
  const radiusZ = blueprint.radiusZ + row * blueprint.depth;
  const x = radiusX * Math.sin(angle);
  const z = radiusZ * Math.cos(angle);
  return {
    posX: Number(x.toFixed(3)),
    posY: Number((blueprint.baseY + row * blueprint.rise).toFixed(3)),
    posZ: Number(z.toFixed(3)),
    rotation: Number((Math.atan2(x, z) + Math.PI).toFixed(3)),
  };
}

async function seedDemoAccountsAndStadium() {
  const db = getDb();
  const adminPasswordHash = await bcrypt.hash(DEMO_ADMIN_PASSWORD, 12);
  const userPasswordHash = await bcrypt.hash(DEMO_USER_PASSWORD, 12);

  await db.user.upsert({
    where: { email: DEMO_ADMIN_EMAIL },
    update: { passwordHash: adminPasswordHash, role: "admin" },
    create: { email: DEMO_ADMIN_EMAIL, passwordHash: adminPasswordHash, role: "admin" },
  });
  await db.user.upsert({
    where: { email: DEMO_USER_EMAIL },
    update: { passwordHash: userPasswordHash, role: "user" },
    create: { email: DEMO_USER_EMAIL, passwordHash: userPasswordHash, role: "user" },
  });

  const existingVenue = await db.venue.findFirst({ where: { name: STADIUM_NAME } });
  const venue = existingVenue ?? await db.venue.create({
    data: {
      name: STADIUM_NAME,
      address: "1 Stadium Road",
      city: "Mumbai",
      country: "India",
    },
  });

  let layout = await db.venueLayout.findFirst({
    where: { venueId: venue.id, name: LAYOUT_NAME },
    include: { sections: true },
  });
  if (!layout) {
    layout = await db.venueLayout.create({
      data: {
        venueId: venue.id,
        name: LAYOUT_NAME,
        modelUrl: "procedural://venux-national-stadium",
        cameraPosition: { x: 0, y: 34, z: 48 },
        cameraTarget: { x: 0, y: 2, z: 0 },
        sections: {
          create: SECTION_NAMES.map((name, index) => {
            const order = index + 1;
            return {
              name,
              order,
              cameraPosition: { x: 0, y: 15, z: 24 },
              cameraTarget: { x: 0, y: 2, z: 0 },
            };
          }),
        },
      },
      include: { sections: true },
    });
  }

  const sectionByOrder = new Map(layout.sections.map((section) => [section.order, section]));
  for (let index = 0; index < SECTION_NAMES.length; index += 1) {
    const order = index + 1;
    let section = sectionByOrder.get(order);
    if (!section) {
      section = await db.section.create({
        data: {
          layoutId: layout.id,
          name: SECTION_NAMES[index],
          order,
          cameraPosition: { x: 0, y: 15, z: 24 },
          cameraTarget: { x: 0, y: 2, z: 0 },
        },
      });
      sectionByOrder.set(order, section);
    }

    const tier = order <= 2 ? 0 : 1;
    const rows = tier === 0 ? 6 : 4;
    const seats = Array.from({ length: rows * 14 }, (_, seatIndex) => {
      const row = Math.floor(seatIndex / 14);
      const seatNumber = (seatIndex % 14) + 1;
      return {
        sectionId: section!.id,
        row: String.fromCharCode(65 + row),
        number: String(seatNumber),
        ...seatCoordinates(order, tier, row, seatNumber - 1),
        viewMetadata: { eyeHeight: 1.15, lookAt: { x: 0, y: 1.5, z: 0 } },
      };
    });
    await db.physicalSeat.createMany({ data: seats, skipDuplicates: true });
  }

  const seating = await db.section.findMany({
    where: { layoutId: layout.id },
    include: { seats: true },
    orderBy: { order: "asc" },
  });
  const totalSeats = seating.reduce((sum, section) => sum + section.seats.length, 0);

  const event = await db.event.upsert({
    where: { code: DEMO_EVENT_CODE },
    update: {
      title: "Neon Pulse World Tour",
      description: "A stadium-scale live music demo with assigned seats and an interactive 3D venue.",
      venue: STADIUM_NAME,
      category: "concert",
      dateTime: new Date("2030-09-21T15:30:00.000Z"),
      price: 1800,
      seatsAvailable: totalSeats,
      published: true,
      archived: false,
      seatingMode: "ASSIGNED",
      venueId: venue.id,
      layoutId: layout.id,
    },
    create: {
      code: DEMO_EVENT_CODE,
      title: "Neon Pulse World Tour",
      description: "A stadium-scale live music demo with assigned seats and an interactive 3D venue.",
      venue: STADIUM_NAME,
      category: "concert",
      dateTime: new Date("2030-09-21T15:30:00.000Z"),
      price: 1800,
      seatsAvailable: totalSeats,
      published: true,
      archived: false,
      seatingMode: "ASSIGNED",
      venueId: venue.id,
      layoutId: layout.id,
    },
  });

  await db.eventSeat.createMany({
    data: seating.flatMap((section) => section.seats.map((seat) => ({
      eventId: event.id,
      seatId: seat.id,
      status: "AVAILABLE" as const,
      price: section.order <= 2 ? 1800 + (Number(seat.row.charCodeAt(0)) - 65) * 90 : 2400 + (Number(seat.row.charCodeAt(0)) - 65) * 120,
    }))),
    skipDuplicates: true,
  });

  const availableSeats = await db.eventSeat.count({
    where: { eventId: event.id, status: "AVAILABLE" },
  });
  await db.event.update({ where: { id: event.id }, data: { seatsAvailable: availableSeats } });
}

const env = validateAdminEnv(process.env);
const db = getDb();
try {
  const adminPasswordHash = await bcrypt.hash(env.ADMIN_PASSWORD, 12);
  await db.user.upsert({
    where: { email: env.ADMIN_EMAIL },
    update: { passwordHash: adminPasswordHash, role: "admin" },
    create: { email: env.ADMIN_EMAIL, passwordHash: adminPasswordHash, role: "admin" },
  });

  if (process.env.SEED_DEMO_DATA === "true") {
    await seedDemoAccountsAndStadium();
    console.log("Seeded VenuX recruiter demo accounts and stadium event.");
  }
} finally {
  await db.$disconnect();
}
