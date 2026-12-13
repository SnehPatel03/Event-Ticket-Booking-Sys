import { beforeEach, describe, expect, it } from "vitest";

import { useAuthStore } from "./auth";

describe("auth store", () => {
  beforeEach(() => {
    sessionStorage.clear();
    useAuthStore.getState().clearSession();
  });

  it("keeps the JWT in memory and persists a safe session", () => {
    useAuthStore.getState().setSession({
      token: "jwt-token",
      user: {
        id: "user-id",
        email: "user@example.com",
        role: "ADMIN",
      },
    });

    expect(useAuthStore.getState().token).toBe("jwt-token");
    expect(useAuthStore.getState().user?.role).toBe("ADMIN");
    expect(JSON.parse(sessionStorage.getItem("venux-auth") ?? "{}")).toMatchObject({
      token: "jwt-token",
      user: {
        email: "user@example.com",
        role: "ADMIN",
      },
    });
  });

  it("clears the in-memory and persisted session", () => {
    useAuthStore.getState().setSession({
      token: "jwt-token",
      user: {
        id: "user-id",
        email: "user@example.com",
        role: "USER",
      },
    });
    useAuthStore.getState().clearSession();

    expect(useAuthStore.getState().token).toBeNull();
    expect(useAuthStore.getState().user).toBeNull();
    expect(sessionStorage.getItem("venux-auth")).toBeNull();
  });
});
