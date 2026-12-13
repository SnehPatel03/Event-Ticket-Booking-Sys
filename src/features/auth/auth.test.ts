import bcrypt from "bcryptjs";
import request from "supertest";
import { beforeAll, beforeEach, describe, expect, it, vi } from "vitest";

const dbMock = vi.hoisted(() => ({
  user: {
    findUnique: vi.fn(),
    create: vi.fn(),
  },
}));

vi.mock("../../db/client.js", () => ({ getDb: () => dbMock }));

let app: Awaited<typeof import("../../app.js")>["app"];

beforeAll(async () => {
  vi.stubEnv("DATABASE_URL", "postgresql://user:password@host/database");
  vi.stubEnv("JWT_SECRET", "test-jwt-secret-that-is-at-least-32-chars");
  app = (await import("../../app.js")).app;
  app.set("trust proxy", 1);
});

beforeEach(() => {
  dbMock.user.findUnique.mockReset();
  dbMock.user.create.mockReset();
});

describe("POST /api/auth/register", () => {
  it("registers a user with the user role", async () => {
    dbMock.user.findUnique.mockResolvedValue(null);
    dbMock.user.create.mockImplementation(async ({ data }) => ({
      id: "user-id",
      email: data.email,
      passwordHash: data.passwordHash,
      role: "user",
      createdAt: new Date(),
      updatedAt: new Date(),
    }));

    const response = await request(app).post("/api/auth/register").send({
      email: "new@example.com",
      password: "Password123!",
    });

    expect(response.status).toBe(201);
    expect(response.body.user).toEqual({
      id: "user-id",
      email: "new@example.com",
      role: "user",
    });
    expect(response.body.token).toEqual(expect.any(String));
    expect(response.body.user).not.toHaveProperty("passwordHash");
    expect(dbMock.user.create).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          email: "new@example.com",
          role: "user",
          passwordHash: expect.not.stringMatching("Password123!"),
        }),
      }),
    );
  });

  it("returns 409 for a duplicate email", async () => {
    dbMock.user.findUnique.mockResolvedValue({
      id: "existing-id",
      email: "existing@example.com",
      passwordHash: "hash",
      role: "user",
    });

    const response = await request(app).post("/api/auth/register").send({
      email: "existing@example.com",
      password: "Password123!",
    });

    expect(response.status).toBe(409);
    expect(response.body.error.code).toBe("EMAIL_ALREADY_EXISTS");
  });

  it("validates registration input", async () => {
    const response = await request(app).post("/api/auth/register").send({
      email: "not-an-email",
      password: "short",
    });

    expect(response.status).toBe(400);
    expect(response.body.error.code).toBe("VALIDATION_ERROR");
  });
});

describe("auth repository", () => {
  it("maps a Prisma P2002 error to a duplicate email error", async () => {
    dbMock.user.create.mockRejectedValue({
      name: "PrismaClientKnownRequestError",
      code: "P2002",
    });
    const { createAuthUser } = await import("./auth.repository.js");

    await expect(
      createAuthUser({
        email: "duplicate@example.com",
        passwordHash: "hash",
        role: "user",
      }),
    ).rejects.toMatchObject({
      statusCode: 409,
      code: "EMAIL_ALREADY_EXISTS",
    });
  });
});

describe("POST /api/auth/login", () => {
  it("logs in with a valid email and password", async () => {
    dbMock.user.findUnique.mockResolvedValue({
      id: "user-id",
      email: "user@example.com",
      passwordHash: await bcrypt.hash("Password123!", 10),
      role: "user",
    });

    const response = await request(app).post("/api/auth/login").send({
      email: "user@example.com",
      password: "Password123!",
    });

    expect(response.status).toBe(200);
    expect(response.body.user).toEqual({
      id: "user-id",
      email: "user@example.com",
      role: "user",
    });
    expect(response.body.token).toEqual(expect.any(String));
    expect(response.body.user).not.toHaveProperty("passwordHash");
  });

  it("uses the same 401 response for wrong email and wrong password", async () => {
    dbMock.user.findUnique.mockResolvedValueOnce(null).mockResolvedValueOnce({
      id: "user-id",
      email: "user@example.com",
      passwordHash: await bcrypt.hash("Password123!", 10),
      role: "user",
    });

    const wrongEmail = await request(app).post("/api/auth/login").send({
      email: "missing@example.com",
      password: "Password123!",
    });
    const wrongPassword = await request(app).post("/api/auth/login").send({
      email: "user@example.com",
      password: "WrongPassword123!",
    });

    expect(wrongEmail.status).toBe(401);
    expect(wrongPassword.status).toBe(401);
    expect(wrongEmail.body.error).toEqual(wrongPassword.body.error);
    expect(wrongEmail.body.error.message).toBe("Invalid email or password");
  });
});

describe("auth rate limiter", () => {
  it("returns 429 after the auth request limit", async () => {
    dbMock.user.findUnique.mockResolvedValue(null);

    for (let attempt = 0; attempt < 10; attempt += 1) {
      await request(app)
        .post("/api/auth/login")
        .set("X-Forwarded-For", "203.0.113.10")
        .send({
          email: "missing@example.com",
          password: "Password123!",
        });
    }

    const response = await request(app)
      .post("/api/auth/login")
      .set("X-Forwarded-For", "203.0.113.10")
      .send({
        email: "missing@example.com",
        password: "Password123!",
      });

    expect(response.status).toBe(429);
  });
});
