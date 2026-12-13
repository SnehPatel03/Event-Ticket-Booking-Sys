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
    findUnique: vi.fn(),
    delete: vi.fn(),
    updateMany: vi.fn(),
  },
  venue: {
    findFirst: vi.fn(),
    create: vi.fn(),
  },
  booking: {
    findMany: vi.fn(),
    count: vi.fn(),
  },
  $transaction: vi.fn(),
}));

vi.mock("../../db/client.js", () => ({ getDb: () => dbMock }));

let app: Awaited<typeof import("../../app.js")>["app"];
let adminToken: string;
let userToken: string;
const eventId = "550e8400-e29b-41d4-a716-446655440000";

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
  dbMock.$transaction.mockImplementation((operation) => operation(dbMock));
  dbMock.booking.count.mockResolvedValue(0);
  dbMock.user.findUnique.mockImplementation(({ where }) =>
    Promise.resolve(
      where.id === "admin-id"
        ? { id: "admin-id", role: "admin" }
        : { id: "user-id", role: "user" },
    ),
  );
  dbMock.venue.findFirst.mockResolvedValue({
    id: "550e8400-e29b-41d4-a716-446655440001",
  });
  dbMock.event.findUnique.mockResolvedValue({
    id: eventId,
    seatingMode: "GENERAL_ADMISSION",
  });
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
      id: eventId,
      code: "EVT-ABC123",
      title: "Concert",
      description: null,
      venue: "Arena",
      category: "music",
      dateTime: new Date("2030-01-01T10:00:00Z"),
      price: 25,
      seatsAvailable: 100,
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
        dateTime: "2030-01-01T10:00:00Z",
        price: 25,
        seatsAvailable: 100,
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
        dateTime: "2030-01-01T10:00:00Z",
        price: 25,
        seatsAvailable: 100,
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

  it("lists all events for the admin event manager", async () => {
    dbMock.event.findMany.mockResolvedValue([]);

    const response = await request(app)
      .get("/api/admin/events")
      .set(auth(adminToken));

    expect(response.status).toBe(200);
    expect(response.body.events).toEqual([]);
  });

  it("answers the SPA authorization preflight", async () => {
    const response = await request(app)
      .options("/api/events")
      .set("Origin", "http://localhost:5173")
      .set("Access-Control-Request-Method", "GET")
      .set("Access-Control-Request-Headers", "authorization,content-type");

    expect(response.status).toBe(204);
    expect(response.headers["access-control-allow-origin"]).toBe("http://localhost:5173");
    expect(response.headers["access-control-allow-headers"].toLowerCase()).toContain("authorization");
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
      id: eventId,
      code: "EVT-ABC123",
      title: "Updated",
      description: null,
      venue: "Arena",
      category: "music",
      dateTime: new Date("2030-01-01T10:00:00Z"),
      price: 30,
      seatsAvailable: 100,
      createdAt: new Date(),
      updatedAt: new Date(),
    });
    dbMock.event.delete.mockResolvedValue({});

    const update = await request(app)
      .put(`/api/events/${eventId}`)
      .set(auth(adminToken))
      .send({ title: "Updated", price: 30, published: false });
    const removal = await request(app)
      .delete(`/api/events/${eventId}`)
      .set(auth(adminToken));

    expect(update.status).toBe(200);
    expect(update.body.event.title).toBe("Updated");
    expect(dbMock.event.update).toHaveBeenCalledWith(expect.objectContaining({
      data: expect.objectContaining({ published: false }),
    }));
    expect(removal.status).toBe(200);
    expect(removal.body.archived).toBe(false);
  });

  it("archives an event with bookings instead of deleting it", async () => {
    dbMock.booking.count.mockResolvedValue(1);
    dbMock.event.update.mockResolvedValue({});

    const response = await request(app)
      .delete(`/api/events/${eventId}`)
      .set(auth(adminToken));

    expect(response.status).toBe(200);
    expect(response.body).toEqual({ archived: true });
    expect(dbMock.event.delete).not.toHaveBeenCalled();
  });

  it("adds seats as admin", async () => {
    dbMock.event.update.mockResolvedValue({
      id: eventId,
      code: "EVT-ABC123",
      seatsAvailable: 150,
    });

    const response = await request(app)
      .post(`/api/events/${eventId}/add-seats`)
      .set(auth(adminToken))
      .send({ seats: 50 });

    expect(response.status).toBe(200);
    expect(response.body.event.seatsAvailable).toBe(150);
  });
});
