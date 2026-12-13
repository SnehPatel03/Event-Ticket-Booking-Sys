import request from "supertest";
import { beforeAll, beforeEach, describe, expect, it, vi } from "vitest";

import { fixedClock } from "../../shared/clock.js";

const dbMock = vi.hoisted(() => ({
  user: {
    findUnique: vi.fn(),
  },
  event: {
    findUnique: vi.fn(),
    updateMany: vi.fn(),
    update: vi.fn(),
  },
  booking: {
    findUnique: vi.fn(),
    findMany: vi.fn(),
    create: vi.fn(),
    updateMany: vi.fn(),
  },
  $transaction: vi.fn(),
}));

vi.mock("../../db/client.js", () => ({ getDb: () => dbMock }));

let app: Awaited<typeof import("../../app.js")>["app"];
let userToken: string;
const eventId = "550e8400-e29b-41d4-a716-446655440000";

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

describe("POST /api/events/:id/book", () => {
  it("rejects unauthenticated requests", async () => {
    const response = await request(app)
      .post(`/api/events/${eventId}/book`)
      .send({ tickets: 1 });

    expect(response.status).toBe(401);
    expect(response.body.error.code).toBe("UNAUTHORIZED");
  });

  it("rejects an invalid event id", async () => {
    const response = await request(app)
      .post("/api/events/not-a-uuid/book")
      .set(auth())
      .send({ tickets: 1 });

    expect(response.status).toBe(400);
    expect(response.body.error.code).toBe("VALIDATION_ERROR");
  });

  it.each(["2", 1.5, 0, -1])(
    "rejects invalid tickets value %s without changing seats",
    async (tickets) => {
      const response = await request(app)
        .post(`/api/events/${eventId}/book`)
        .set(auth())
        .send({ tickets });

      expect(response.status).toBe(400);
      expect(response.body.error.code).toBe("VALIDATION_ERROR");
      expect(response.body.error.message).toContain("Tickets");
      expect(dbMock.event.updateMany).not.toHaveBeenCalled();
    },
  );

  it("rejects tickets above seatsAvailable without changing seats", async () => {
    const updateMany = vi.fn();
    dbMock.event.findUnique.mockResolvedValue({
      id: eventId,
      dateTime: new Date("2030-01-01T10:00:00Z"),
      seatsAvailable: 2,
      price: 25,
    });
    dbMock.$transaction.mockImplementation(async (callback) =>
      callback({
        event: {
          findUnique: vi.fn().mockResolvedValue({
            id: eventId,
            dateTime: new Date("2030-01-01T10:00:00Z"),
            seatsAvailable: 2,
            price: 25,
          }),
          updateMany,
        },
        booking: { create: vi.fn() },
      }),
    );

    const response = await request(app)
      .post(`/api/events/${eventId}/book`)
      .set(auth())
      .send({ tickets: 3 });

    expect(response.status).toBe(422);
    expect(response.body.error.code).toBe("NOT_ENOUGH_SEATS");
    expect(updateMany).not.toHaveBeenCalled();
  });

  it("stores a price snapshot and booking metadata", async () => {
    dbMock.event.findUnique.mockResolvedValue({
      id: eventId,
      dateTime: new Date("2030-01-01T10:00:00Z"),
      seatsAvailable: 10,
      price: 25,
    });
    const create = vi.fn().mockResolvedValue({
      id: "booking-id",
      userId: "user-id",
      eventId,
      tickets: 2,
      totalPrice: 50,
      bookedAt: new Date("2030-01-01T09:00:00Z"),
      status: "confirmed",
    });
    dbMock.$transaction.mockImplementation(async (callback) =>
      callback({
        event: {
          findUnique: vi.fn().mockResolvedValue({
            id: eventId,
            dateTime: new Date("2030-01-01T10:00:00Z"),
            seatsAvailable: 10,
            price: 25,
          }),
          updateMany: vi.fn().mockResolvedValue({ count: 1 }),
        },
        booking: { create },
      }),
    );

    const response = await request(app)
      .post(`/api/events/${eventId}/book`)
      .set(auth())
      .send({ tickets: 2 });

    expect(response.status).toBe(201);
    expect(create).toHaveBeenCalledWith({
      data: expect.objectContaining({
        userId: "user-id",
        eventId,
        tickets: 2,
        status: "confirmed",
      }),
    });
    expect(create.mock.calls[0][0].data.totalPrice.toString()).toBe("50");
    expect(response.body.booking.totalPrice).toBe(50);
  });

  it("rejects past or already-started events using the injected clock", async () => {
    const { createBookingsService } = await import("./bookings.service.js");
    const repository = {
      findEventForBooking: vi.fn().mockResolvedValue({
        id: eventId,
        dateTime: new Date("2030-01-01T10:00:00Z"),
        seatsAvailable: 10,
        price: 25,
      }),
      bookTickets: vi.fn(),
      findBookingsByUser: vi.fn(),
      findBookingForCancellation: vi.fn(),
      cancelBooking: vi.fn(),
    };
    const service = createBookingsService(
      fixedClock(new Date("2030-01-01T10:00:00Z")),
      repository,
    );

    await expect(
      service.bookTickets("user-id", eventId, 1),
    ).rejects.toMatchObject({
      statusCode: 422,
      code: "EVENT_ALREADY_STARTED",
    });
    expect(repository.bookTickets).not.toHaveBeenCalled();
  });

  it("allows only one of two concurrent users to take the last seat", async () => {
    const { bookTicketsRepository } = await import("./bookings.repository.js");
    const updateMany = vi
      .fn()
      .mockResolvedValueOnce({ count: 1 })
      .mockResolvedValueOnce({ count: 0 });
    const create = vi.fn().mockResolvedValue({
      id: "booking-id",
      tickets: 1,
    });
    dbMock.$transaction.mockImplementation(async (callback) =>
      callback({
        event: {
          findUnique: vi.fn().mockResolvedValue({
            id: eventId,
            dateTime: new Date("2030-01-01T10:00:00Z"),
            seatsAvailable: 1,
            price: 25,
          }),
          updateMany,
        },
        booking: { create },
      }),
    );

    const results = await Promise.allSettled([
      bookTicketsRepository("user-1", eventId, 1, new Date("2030-01-01T09:00:00Z")),
      bookTicketsRepository("user-2", eventId, 1, new Date("2030-01-01T09:00:00Z")),
    ]);

    expect(results.filter((result) => result.status === "fulfilled")).toHaveLength(1);
    expect(results.filter((result) => result.status === "rejected")).toHaveLength(1);
  });
});

describe("GET /api/bookings/me", () => {
  it("rejects unauthenticated requests", async () => {
    const response = await request(app).get("/api/bookings/me");

    expect(response.status).toBe(401);
    expect(response.body.error.code).toBe("UNAUTHORIZED");
  });

  it("includes event summaries and a canCancel flag", async () => {
    dbMock.booking.findMany.mockResolvedValue([
      {
        id: "booking-id",
        eventId,
        tickets: 2,
        totalPrice: 50,
        bookedAt: new Date("2030-01-01T09:00:00Z"),
        status: "confirmed",
        event: {
          id: eventId,
          code: "EVT-ABC123",
          title: "Concert",
          dateTime: new Date("2030-01-01T10:00:00Z"),
          price: 25,
        },
      },
    ]);

    const response = await request(app)
      .get("/api/bookings/me")
      .set(auth());

    expect(response.status).toBe(200);
    expect(response.body.bookings[0]).toMatchObject({
      canCancel: true,
      event: {
        code: "EVT-ABC123",
        title: "Concert",
      },
    });
  });
});

describe("POST /api/bookings/:id/cancel", () => {
  it("rejects unauthenticated requests", async () => {
    const response = await request(app)
      .post("/api/bookings/booking-id/cancel");

    expect(response.status).toBe(401);
    expect(response.body.error.code).toBe("UNAUTHORIZED");
  });

  it("rejects cancellation by a non-owner", async () => {
    const { createBookingsService } = await import("./bookings.service.js");
    const repository = {
      findEventForBooking: vi.fn(),
      bookTickets: vi.fn(),
      findBookingsByUser: vi.fn(),
      findBookingForCancellation: vi.fn().mockResolvedValue({
        id: "booking-id",
        userId: "other-user",
        eventId,
        tickets: 2,
        status: "confirmed",
        event: {
          dateTime: new Date("2030-01-01T10:00:00Z"),
        },
      }),
      cancelBooking: vi.fn(),
    };
    const service = createBookingsService(
      fixedClock(new Date("2030-01-01T09:00:00Z")),
      repository,
    );

    await expect(
      service.cancelBooking("user-id", "booking-id"),
    ).rejects.toMatchObject({
      statusCode: 403,
      code: "FORBIDDEN",
    });
    expect(repository.cancelBooking).not.toHaveBeenCalled();
  });

  it("rejects cancellation after the event starts", async () => {
    const { createBookingsService } = await import("./bookings.service.js");
    const repository = {
      findEventForBooking: vi.fn(),
      bookTickets: vi.fn(),
      findBookingsByUser: vi.fn(),
      findBookingForCancellation: vi.fn().mockResolvedValue({
        id: "booking-id",
        userId: "user-id",
        eventId,
        tickets: 2,
        status: "confirmed",
        event: {
          dateTime: new Date("2030-01-01T10:00:00Z"),
        },
      }),
      cancelBooking: vi.fn(),
    };
    const service = createBookingsService(
      fixedClock(new Date("2030-01-01T10:00:00Z")),
      repository,
    );

    await expect(
      service.cancelBooking("user-id", "booking-id"),
    ).rejects.toMatchObject({
      statusCode: 409,
      code: "EVENT_ALREADY_STARTED",
    });
  });

  it("rejects a booking that is already cancelled", async () => {
    const { createBookingsService } = await import("./bookings.service.js");
    const repository = {
      findEventForBooking: vi.fn(),
      bookTickets: vi.fn(),
      findBookingsByUser: vi.fn(),
      findBookingForCancellation: vi.fn().mockResolvedValue({
        id: "booking-id",
        userId: "user-id",
        eventId,
        tickets: 2,
        status: "cancelled",
        event: {
          dateTime: new Date("2030-01-01T10:00:00Z"),
        },
      }),
      cancelBooking: vi.fn(),
    };
    const service = createBookingsService(
      fixedClock(new Date("2030-01-01T09:00:00Z")),
      repository,
    );

    await expect(
      service.cancelBooking("user-id", "booking-id"),
    ).rejects.toMatchObject({
      statusCode: 409,
      code: "BOOKING_ALREADY_CANCELLED",
    });
  });

  it("marks cancelled and restores seats in one transaction", async () => {
    const { cancelBookingRepository } = await import("./bookings.repository.js");
    const updateMany = vi.fn().mockResolvedValue({ count: 1 });
    const eventUpdate = vi.fn().mockResolvedValue({});
    const findUnique = vi.fn().mockResolvedValue({
      id: "booking-id",
      status: "cancelled",
    });
    dbMock.$transaction.mockImplementation(async (callback) =>
      callback({
        booking: { updateMany, findUnique },
        event: { update: eventUpdate },
      }),
    );

    await cancelBookingRepository("booking-id", eventId, 2);

    expect(updateMany).toHaveBeenCalledWith({
      where: {
        id: "booking-id",
        status: "confirmed",
      },
      data: { status: "cancelled" },
    });
    expect(eventUpdate).toHaveBeenCalledWith({
      where: { id: eventId },
      data: { seatsAvailable: { increment: 2 } },
    });
  });
});
