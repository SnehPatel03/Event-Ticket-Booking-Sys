import request from "supertest";
import { beforeEach, describe, expect, it, vi } from "vitest";

const { queryRaw } = vi.hoisted(() => ({ queryRaw: vi.fn() }));
vi.mock("../../db/client.js", () => ({
  getDb: () => ({ $queryRaw: queryRaw }),
}));

import { app } from "../../app.js";

describe("GET /health", () => {
  beforeEach(() => queryRaw.mockResolvedValue([{ "?column?": 1 }]));

  it("returns a healthy status", async () => {
    const response = await request(app).get("/health");

    expect(response.status).toBe(200);
    expect(response.body).toEqual({ status: "ok" });
  });
});
