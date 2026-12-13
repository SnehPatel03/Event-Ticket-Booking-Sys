import request from "supertest";
import { beforeAll, beforeEach, describe, expect, it, vi } from "vitest";

const dbMock = vi.hoisted(() => ({
  user: {
    findUnique: vi.fn(),
  },
  venue: {
    findMany: vi.fn(),
    findUnique: vi.fn(),
    create: vi.fn(),
    update: vi.fn(),
  },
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

describe("venues routes", () => {
  it("requires authentication for venue list and detail", async () => {
    const list = await request(app).get("/api/venues");
    const detail = await request(app).get(
      "/api/venues/550e8400-e29b-41d4-a716-446655440000",
    );

    expect(list.status).toBe(401);
    expect(detail.status).toBe(401);
  });

  it("allows authenticated users to list venues", async () => {
    dbMock.venue.findMany.mockResolvedValue([]);

    const response = await request(app)
      .get("/api/venues")
      .set(auth(userToken));

    expect(response.status).toBe(200);
    expect(response.body.venues).toEqual([]);
  });

  it("allows authenticated users to get a venue", async () => {
    dbMock.venue.findUnique.mockResolvedValue({
      id: "550e8400-e29b-41d4-a716-446655440000",
      name: "Kata Arena",
      address: "1 Main Street",
      city: "Toronto",
      country: "Canada",
      createdAt: new Date(),
      updatedAt: new Date(),
    });

    const response = await request(app)
      .get("/api/venues/550e8400-e29b-41d4-a716-446655440000")
      .set(auth(userToken));

    expect(response.status).toBe(200);
    expect(response.body.venue.name).toBe("Kata Arena");
  });

  it("requires admin role to create or update a venue", async () => {
    const create = await request(app)
      .post("/api/venues")
      .set(auth(userToken))
      .send({
        name: "Kata Arena",
        address: "1 Main Street",
        city: "Toronto",
        country: "Canada",
      });
    const update = await request(app)
      .patch("/api/venues/550e8400-e29b-41d4-a716-446655440000")
      .set(auth(userToken))
      .send({ name: "Updated Arena" });

    expect(create.status).toBe(403);
    expect(update.status).toBe(403);
  });

  it("validates venue create and update input", async () => {
    const create = await request(app)
      .post("/api/venues")
      .set(auth(adminToken))
      .send({ name: "", address: "", city: "", country: "" });
    const update = await request(app)
      .patch("/api/venues/550e8400-e29b-41d4-a716-446655440000")
      .set(auth(adminToken))
      .send({});

    expect(create.status).toBe(400);
    expect(create.body.error.code).toBe("VALIDATION_ERROR");
    expect(update.status).toBe(400);
    expect(update.body.error.code).toBe("VALIDATION_ERROR");
  });

  it("creates and updates a venue as admin", async () => {
    dbMock.venue.create.mockResolvedValue({
      id: "550e8400-e29b-41d4-a716-446655440000",
      name: "Kata Arena",
      address: "1 Main Street",
      city: "Toronto",
      country: "Canada",
      createdAt: new Date(),
      updatedAt: new Date(),
    });
    dbMock.venue.update.mockResolvedValue({
      id: "550e8400-e29b-41d4-a716-446655440000",
      name: "Updated Arena",
      address: "1 Main Street",
      city: "Toronto",
      country: "Canada",
      createdAt: new Date(),
      updatedAt: new Date(),
    });

    const create = await request(app)
      .post("/api/venues")
      .set(auth(adminToken))
      .send({
        name: "Kata Arena",
        address: "1 Main Street",
        city: "Toronto",
        country: "Canada",
      });
    const update = await request(app)
      .patch("/api/venues/550e8400-e29b-41d4-a716-446655440000")
      .set(auth(adminToken))
      .send({ name: "Updated Arena" });

    expect(create.status).toBe(201);
    expect(create.body.venue.name).toBe("Kata Arena");
    expect(update.status).toBe(200);
    expect(update.body.venue.name).toBe("Updated Arena");
  });
});
