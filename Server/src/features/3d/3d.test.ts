import request from "supertest";
import { beforeAll, beforeEach, describe, expect, it, vi } from "vitest";

const dbMock = vi.hoisted(() => ({
  user: {
    findUnique: vi.fn(),
  },
  event: {
    findUnique: vi.fn(),
  },
  eventSeat: {
    findMany: vi.fn(),
  },
  booking: {
    findUnique: vi.fn(),
  },
}));

vi.mock("../../db/client.js", () => ({ getDb: () => dbMock }));

let app: Awaited<typeof import("../../app.js")>["app"];
let userToken: string;
const eventId = "550e8400-e29b-41d4-a716-446655440000";
const layoutId = "550e8400-e29b-41d4-a716-446655440001";
const sectionId = "550e8400-e29b-41d4-a716-446655440002";
const seatId = "550e8400-e29b-41d4-a716-446655440003";

beforeAll(async () => {
  vi.stubEnv("DATABASE_URL", "postgresql://user:password@host/database");
  vi.stubEnv("JWT_SECRET", "test-jwt-secret-that-is-at-least-32-chars");
  const { signToken } = await import("../auth/token-service.js");
  userToken = signToken(process.env.JWT_SECRET!, {
    sub: "user-id",
    role: "user",
  });
  app = (await import("../../app.js")).app;
});

beforeEach(() => {
  vi.clearAllMocks();
  dbMock.user.findUnique.mockResolvedValue({
    id: "user-id",
    role: "user",
  });
});

function auth() {
  return { Authorization: `Bearer ${userToken}` };
}

describe("Layer 2 route authentication", () => {
  it.each([
    ["get", `/api/events/${eventId}`],
    ["get", `/api/events/${eventId}/seats`],
    ["get", `/api/events/${eventId}/seats/${seatId}`],
    ["post", `/api/events/${eventId}/holds`],
    ["delete", `/api/events/${eventId}/holds`],
    ["get", `/api/events/${eventId}/holds/me`],
    ["get", `/api/bookings/${seatId}`],
    ["patch", `/api/bookings/${seatId}/cancel`],
    ["get", `/api/venues/${eventId}/layouts`],
    ["get", `/api/layouts/${layoutId}`],
    ["get", `/api/layouts/${layoutId}/sections`],
    ["get", `/api/sections/${sectionId}/seats`],
  ])("%s %s requires authentication", async (method, path) => {
    const response = await request(app)[method](path);

    expect(response.status).toBe(401);
    expect(response.body.error.code).toBe("UNAUTHORIZED");
  });
});

describe("Layer 2 validation", () => {
  it("rejects more than six held seats", async () => {
    const response = await request(app)
      .post(`/api/events/${eventId}/holds`)
      .set(auth())
      .send({
        eventSeatIds: Array.from({ length: 7 }, (_, index) =>
          `550e8400-e29b-41d4-a716-${String(index).padStart(12, "0")}`,
        ),
      });

    expect(response.status).toBe(400);
    expect(response.body.error.code).toBe("VALIDATION_ERROR");
  });

  it("rejects invalid bulk seat input", async () => {
    const response = await request(app)
      .post(`/api/sections/${sectionId}/seats`)
      .set(auth())
      .send({ seats: [] });

    expect(response.status).toBe(403);
  });
});

describe("assigned seating booking", () => {
  it("tells clients to use seat flow for assigned events", async () => {
    dbMock.event.findUnique.mockResolvedValue({
      id: eventId,
      dateTime: new Date("2030-01-01T10:00:00Z"),
      seatsAvailable: 10,
      price: 25,
      seatingMode: "ASSIGNED",
    });

    const response = await request(app)
      .post(`/api/events/${eventId}/book`)
      .set(auth())
      .send({ tickets: 2 });

    expect(response.status).toBe(422);
    expect(response.body.error.message).toContain("seat");
  });
});
