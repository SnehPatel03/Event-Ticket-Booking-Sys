import { afterAll, beforeAll, describe, expect, test } from "bun:test";
import bcrypt from "bcryptjs";
import request from "supertest";

import { app } from "../../src/app.js";
import { getDb } from "../../src/db/client.js";

const suffix = crypto.randomUUID().slice(0, 8);
const adminEmail = `kata-admin-${suffix}@example.com`;
const userEmail = `kata-user-${suffix}@example.com`;
const otherEmail = `kata-other-${suffix}@example.com`;
const password = "Password123!";

let adminToken = "";
let userToken = "";
let otherToken = "";

function auth(token: string) {
  return { Authorization: `Bearer ${token}` };
}

function eventBody(eventCode: string, overrides = {}) {
  return {
    eventCode,
    name: `Kata Event ${eventCode}`,
    venue: "Kata Arena",
    category: "music",
    dateTime: "2030-01-01T10:00:00Z",
    ticketPrice: 25,
    seatsAvailable: 10,
    ...overrides,
  };
}

async function login(email: string): Promise<string> {
  const response = await request(app).post("/api/auth/login").send({
    email,
    password,
  });
  expect(response.status).toBe(200);
  return response.body.token;
}

async function createEvent(
  eventCode: string,
  overrides = {},
): Promise<{ id: string; eventCode: string }> {
  const response = await request(app)
    .post("/api/events")
    .set(auth(adminToken))
    .send(eventBody(eventCode, overrides));
  expect(response.status).toBe(201);
  return response.body.event;
}

async function createPastEvent(eventCode: string) {
  return createEvent(eventCode, {
    dateTime: "2020-01-01T10:00:00Z",
  });
}

function expectErrorShape(response: request.Response, status: number, code: string) {
  expect(response.status).toBe(status);
  expect(response.body.error).toEqual({
    code,
    message: expect.any(String),
    details: expect.anything(),
  });
}

beforeAll(async () => {
  const db = getDb();
  await db.user.deleteMany({
    where: {
      email: { in: [adminEmail, userEmail, otherEmail] },
    },
  });
  await db.event.deleteMany({
    where: { code: { startsWith: `KATA-${suffix}` } },
  });

  const passwordHash = await bcrypt.hash(password, 12);
  await db.user.createMany({
    data: [
      { email: adminEmail, passwordHash, role: "admin" },
      { email: userEmail, passwordHash, role: "user" },
      { email: otherEmail, passwordHash, role: "user" },
    ],
  });

  adminToken = await login(adminEmail);
  userToken = await login(userEmail);
  otherToken = await login(otherEmail);
});

afterAll(async () => {
  const db = getDb();
  await db.event.deleteMany({
    where: { code: { startsWith: `KATA-${suffix}` } },
  });
  await db.user.deleteMany({
    where: {
      email: { in: [adminEmail, userEmail, otherEmail] },
    },
  });
  await db.$disconnect();
});

describe("frozen core contract", () => {
  test("protected routes reject missing or bad tokens", async () => {
    const missing = await request(app).get("/api/events");
    const bad = await request(app)
      .get("/api/events")
      .set({ Authorization: "Bearer bad-token" });

    expectErrorShape(missing, 401, "UNAUTHORIZED");
    expectErrorShape(bad, 401, "UNAUTHORIZED");
  });

  test("admin role is required for event mutation", async () => {
    const response = await request(app)
      .post("/api/events")
      .set(auth(userToken))
      .send(eventBody(`KATA-${suffix}-FORBIDDEN`));

    expectErrorShape(response, 403, "FORBIDDEN");
  });

  test("creates a flat event with unique eventCode", async () => {
    const event = await createEvent(`KATA-${suffix}-CREATE`);

    expect(event).toMatchObject({
      id: expect.any(String),
      eventCode: `KATA-${suffix}-CREATE`,
      name: `Kata Event KATA-${suffix}-CREATE`,
      venue: "Kata Arena",
      category: "music",
      dateTime: "2030-01-01T10:00:00.000Z",
      ticketPrice: 25,
      seatsAvailable: 10,
    });

    const conflict = await request(app)
      .post("/api/events")
      .set(auth(adminToken))
      .send(eventBody(`KATA-${suffix}-CREATE`));

    expectErrorShape(conflict, 409, "EVENT_CODE_CONFLICT");
  });

  test("eventCode conflicts on update", async () => {
    const first = await createEvent(`KATA-${suffix}-UPDATE-A`);
    await createEvent(`KATA-${suffix}-UPDATE-B`);

    const response = await request(app)
      .put(`/api/events/${first.id}`)
      .set(auth(adminToken))
      .send({ eventCode: `KATA-${suffix}-UPDATE-B` });

    expectErrorShape(response, 409, "EVENT_CODE_CONFLICT");
  });

  test("search uses the frozen query names", async () => {
    await createEvent(`KATA-${suffix}-SEARCH`);

    const response = await request(app)
      .get("/api/events/search")
      .set(auth(userToken))
      .query({
        name: "Kata Event",
        venue: "Kata Arena",
        category: "music",
        dateFrom: "2029-01-01T00:00:00Z",
        dateTo: "2031-01-01T00:00:00Z",
        minPrice: "20",
        maxPrice: "30",
      });

    expect(response.status).toBe(200);
    expect(response.body.events).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          eventCode: `KATA-${suffix}-SEARCH`,
          venue: "Kata Arena",
          dateTime: "2030-01-01T10:00:00.000Z",
          ticketPrice: 25,
          seatsAvailable: 10,
        }),
      ]),
    );
  });

  test.each(["2", 1.5, 0, -1])(
    "rejects invalid tickets %p and leaves seats unchanged",
    async (tickets) => {
      const event = await createEvent(`KATA-${suffix}-INVALID-${String(tickets)}`);
      const before = await getDb().event.findUnique({
        where: { id: event.id },
        select: { seatsAvailable: true },
      });

      const response = await request(app)
        .post(`/api/events/${event.id}/book`)
        .set(auth(userToken))
        .send({ tickets });

      expectErrorShape(response, 400, "VALIDATION_ERROR");
      const after = await getDb().event.findUnique({
        where: { id: event.id },
        select: { seatsAvailable: true },
      });
      expect(after?.seatsAvailable).toBe(before?.seatsAvailable);
    },
  );

  test("rejects tickets above seats available", async () => {
    const event = await createEvent(`KATA-${suffix}-TOO-MANY`);

    const response = await request(app)
      .post(`/api/events/${event.id}/book`)
      .set(auth(userToken))
      .send({ tickets: 11 });

    expectErrorShape(response, 422, "NOT_ENOUGH_SEATS");
  });

  test("past and already-started events cannot be booked", async () => {
    const event = await createPastEvent(`KATA-${suffix}-PAST`);

    const response = await request(app)
      .post(`/api/events/${event.id}/book`)
      .set(auth(userToken))
      .send({ tickets: 1 });

    expectErrorShape(response, 422, "EVENT_ALREADY_STARTED");
  });

  test("booking stores a price snapshot and immutable metadata", async () => {
    const event = await createEvent(`KATA-${suffix}-SNAPSHOT`);
    const bookingResponse = await request(app)
      .post(`/api/events/${event.id}/book`)
      .set(auth(userToken))
      .send({ tickets: 2 });

    expect(bookingResponse.status).toBe(201);
    expect(bookingResponse.body.booking).toMatchObject({
      tickets: 2,
      totalPrice: 50,
      status: "confirmed",
      bookedAt: expect.any(String),
    });

    await request(app)
      .put(`/api/events/${event.id}`)
      .set(auth(adminToken))
      .send({ ticketPrice: 99 });

    const booking = await getDb().booking.findUnique({
      where: { id: bookingResponse.body.booking.id },
      select: {
        totalPrice: true,
        tickets: true,
        status: true,
        bookedAt: true,
      },
    });
    expect(Number(booking?.totalPrice)).toBe(50);
    expect(booking?.tickets).toBe(2);
    expect(booking?.status).toBe("confirmed");
    expect(booking?.bookedAt).toBeInstanceOf(Date);
  });

  test("cancel checks owner, time, status and restores seats", async () => {
    const event = await createEvent(`KATA-${suffix}-CANCEL`);
    const bookingResponse = await request(app)
      .post(`/api/events/${event.id}/book`)
      .set(auth(userToken))
      .send({ tickets: 2 });
    const bookingId = bookingResponse.body.booking.id;

    const wrongOwner = await request(app)
      .post(`/api/bookings/${bookingId}/cancel`)
      .set(auth(otherToken));
    expectErrorShape(wrongOwner, 403, "FORBIDDEN");

    const cancelled = await request(app)
      .post(`/api/bookings/${bookingId}/cancel`)
      .set(auth(userToken));
    expect(cancelled.status).toBe(200);
    expect(cancelled.body.booking.status).toBe("cancelled");

    const twice = await request(app)
      .post(`/api/bookings/${bookingId}/cancel`)
      .set(auth(userToken));
    expectErrorShape(twice, 409, "BOOKING_ALREADY_CANCELLED");

    const storedEvent = await getDb().event.findUnique({
      where: { id: event.id },
      select: { seatsAvailable: true },
    });
    expect(storedEvent?.seatsAvailable).toBe(10);
  });

  test("delete archives events with bookings and hard-deletes events without", async () => {
    const bookedEvent = await createEvent(`KATA-${suffix}-ARCHIVE`);
    await request(app)
      .post(`/api/events/${bookedEvent.id}/book`)
      .set(auth(userToken))
      .send({ tickets: 1 });

    const archivedResponse = await request(app)
      .delete(`/api/events/${bookedEvent.id}`)
      .set(auth(adminToken));
    expect(archivedResponse.status).toBe(204);

    const archived = await getDb().event.findUnique({
      where: { id: bookedEvent.id },
      select: { archived: true },
    });
    expect(archived?.archived).toBe(true);

    const emptyEvent = await createEvent(`KATA-${suffix}-HARD-DELETE`);
    const deletedResponse = await request(app)
      .delete(`/api/events/${emptyEvent.id}`)
      .set(auth(adminToken));
    expect(deletedResponse.status).toBe(204);

    const deleted = await getDb().event.findUnique({
      where: { id: emptyEvent.id },
    });
    expect(deleted).toBeNull();
  });

  test("concurrent bookings only allow one user to take the last seat", async () => {
    const event = await createEvent(`KATA-${suffix}-RACE`, {
      seatsAvailable: 1,
    });

    const results = await Promise.all([
      request(app)
        .post(`/api/events/${event.id}/book`)
        .set(auth(userToken))
        .send({ tickets: 1 }),
      request(app)
        .post(`/api/events/${event.id}/book`)
        .set(auth(otherToken))
        .send({ tickets: 1 }),
    ]);

    expect(results.filter((result) => result.status === 201)).toHaveLength(1);
    expect(results.filter((result) => result.status === 422)).toHaveLength(1);
  });
});
