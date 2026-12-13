import request from "supertest";
import { beforeAll, beforeEach, describe, expect, it, vi } from "vitest";

const dbMock = vi.hoisted(() => ({
  user: {
    findUnique: vi.fn(),
  },
  event: {
    create: vi.fn(),
    findMany: vi.fn(),
    update: vi.fn(),
    delete: vi.fn(),
    updateMany: vi.fn(),
  },
  booking: {
    findMany: vi.fn(),
  },
  $transaction: vi.fn(),
}));

vi.mock("../../db/client.js", () => ({ getDb: () => dbMock }));

let app: Awaited<typeof import("../../app.js")>["app"];
let adminToken: string;
let userToken: string;

beforeAll(async () => {
  vi.stubEnv("DATABASE_URL", "postgresql://user:password@host/database");
  vi.stubEnv("JWT_SECRET", "test-jwt-secret-that-is-at-least-32-chars");
  const { signToken } = await import("../auth/token-service.js");
  adminToken = signToken(process.env.JWT_SECRET!, {
    sub: "admin-id",
    role: "admin",
  });
  userToken = signToken(process.env.JWT_SECRET!, {
    sub: "user-id",
    role: "user",
  });
  app = (await import("../../app.js")).app;
});

beforeEach(() => {
  vi.clearAllMocks();
  dbMock.user.findUnique.mockImplementation(({ where }) =>
    Promise.resolve(
      where.id === "admin-id"
        ? { id: "admin-id", role: "admin" }
        : { id: "user-id", role: "user" },
    ),
  );
});

function auth(token: string) {
  return { Authorization: `Bearer ${token}` };
}

describe("protected event endpoints", () => {
  it("rejects requests without a token", async () => {
    const response = await request(app).get("/api/events");

    expect(response.status).toBe(401);
    expect(response.body.error.code).toBe("UNAUTHORIZED");
  });

  it("allows an admin to create an event", async () => {
    dbMock.event.create.mockResolvedValue({
      code: "EVT-ABC123",
      title: "Concert",
      description: null,
      venue: "Arena",
      category: "music",
      startsAt: new Date("2030-01-01T10:00:00Z"),
      endsAt: new Date("2030-01-01T12:00:00Z"),
      price: 25,
      availableSeats: 100,
      createdAt: new Date(),
      updatedAt: new Date(),
    });

    const response = await request(app)
      .post("/api/events")
      .set(auth(adminToken))
      .send({
        title: "Concert",
        venue: "Arena",
        category: "music",
        startsAt: "2030-01-01T10:00:00Z",
        endsAt: "2030-01-01T12:00:00Z",
        price: 25,
        availableSeats: 100,
      });

    expect(response.status).toBe(201);
    expect(response.body.event.code).toMatch(/^EVT-/);
    expect(dbMock.event.create).toHaveBeenCalled();
  });

  it("forbids a regular user from creating an event", async () => {
    const response = await request(app)
      .post("/api/events")
      .set(auth(userToken))
      .send({
        title: "Concert",
        venue: "Arena",
        category: "music",
        startsAt: "2030-01-01T10:00:00Z",
        endsAt: "2030-01-01T12:00:00Z",
        price: 25,
        availableSeats: 100,
      });

    expect(response.status).toBe(403);
    expect(response.body.error.code).toBe("FORBIDDEN");
  });

  it("lists upcoming events", async () => {
    dbMock.event.findMany.mockResolvedValue([]);

    const response = await request(app)
      .get("/api/events")
      .set(auth(userToken));

    expect(response.status).toBe(200);
    expect(response.body.events).toEqual([]);
  });

  it("searches events with filters", async () => {
    dbMock.event.findMany.mockResolvedValue([]);

    const response = await request(app)
      .get("/api/events/search")
      .set(auth(userToken))
      .query({
        name: "concert",
        venue: "arena",
        category: "music",
        from: "2030-01-01T00:00:00Z",
        to: "2030-01-31T00:00:00Z",
        minPrice: "10",
        maxPrice: "50",
      });

    expect(response.status).toBe(200);
    expect(response.body.events).toEqual([]);
  });

  it("updates and deletes an event as admin", async () => {
    dbMock.event.update.mockResolvedValue({
      code: "EVT-ABC123",
      title: "Updated",
      description: null,
      venue: "Arena",
      category: "music",
      startsAt: new Date("2030-01-01T10:00:00Z"),
      endsAt: new Date("2030-01-01T12:00:00Z"),
      price: 30,
      availableSeats: 100,
      createdAt: new Date(),
      updatedAt: new Date(),
    });
    dbMock.event.delete.mockResolvedValue({});

    const update = await request(app)
      .put("/api/events/EVT-ABC123")
      .set(auth(adminToken))
      .send({ title: "Updated", price: 30 });
    const removal = await request(app)
      .delete("/api/events/EVT-ABC123")
      .set(auth(adminToken));

    expect(update.status).toBe(200);
    expect(update.body.event.title).toBe("Updated");
    expect(removal.status).toBe(204);
  });
});

describe("protected booking endpoints", () => {
  it("books tickets and decreases available seats", async () => {
    const tx = {
      event: {
        findUnique: vi.fn().mockResolvedValue({
          code: "EVT-ABC123",
          startsAt: new Date("2030-01-01T10:00:00Z"),
          availableSeats: 100,
        }),
        updateMany: vi.fn().mockResolvedValue({ count: 1 }),
      },
      booking: {
        create: vi.fn().mockResolvedValue({
          id: "booking-id",
          userId: "user-id",
          eventCode: "EVT-ABC123",
          quantity: 2,
          status: "confirmed",
        }),
      },
    };
    dbMock.$transaction.mockImplementation(async (callback) => callback(tx));

    const response = await request(app)
      .post("/api/events/EVT-ABC123/book")
      .set(auth(userToken))
      .send({ tickets: 2 });

    expect(response.status).toBe(201);
    expect(response.body.booking.quantity).toBe(2);
    expect(tx.event.updateMany).toHaveBeenCalled();
  });

  it("adds seats as admin", async () => {
    dbMock.event.update.mockResolvedValue({
      code: "EVT-ABC123",
      availableSeats: 150,
    });

    const response = await request(app)
      .post("/api/events/EVT-ABC123/add-seats")
      .set(auth(adminToken))
      .send({ seats: 50 });

    expect(response.status).toBe(200);
    expect(response.body.event.availableSeats).toBe(150);
  });

  it("returns the logged-in user's bookings", async () => {
    dbMock.booking.findMany.mockResolvedValue([]);

    const response = await request(app)
      .get("/api/bookings/me")
      .set(auth(userToken));

    expect(response.status).toBe(200);
    expect(response.body.bookings).toEqual([]);
  });

  it("cancels a booking and restores seats", async () => {
    const tx = {
      booking: {
        findUnique: vi.fn().mockResolvedValue({
          id: "booking-id",
          userId: "user-id",
          eventCode: "EVT-ABC123",
          quantity: 2,
          status: "confirmed",
        }),
        update: vi.fn().mockResolvedValue({
          id: "booking-id",
          status: "cancelled",
        }),
      },
      event: {
        update: vi.fn().mockResolvedValue({}),
      },
    };
    dbMock.$transaction.mockImplementation(async (callback) => callback(tx));

    const response = await request(app)
      .post("/api/bookings/booking-id/cancel")
      .set(auth(userToken));

    expect(response.status).toBe(200);
    expect(response.body.booking.status).toBe("cancelled");
    expect(tx.event.update).toHaveBeenCalled();
  });
});
