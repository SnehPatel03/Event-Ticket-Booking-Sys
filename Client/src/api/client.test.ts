import { afterEach, describe, expect, it, vi } from "vitest";

import { createApiClient } from "./client";
import { useAuthStore } from "../store/auth";

describe("createApiClient", () => {
  afterEach(() => vi.unstubAllGlobals());

  it("returns a mock event detail through the mock adapter", async () => {
    const client = createApiClient({
      useMocks: true,
      apiBaseUrl: "http://localhost:3000",
      getToken: () => null,
    });

    const event = await client.events.getDetail("event-1");

    expect(event).toMatchObject({
      id: "event-1",
      eventCode: "EVT-VENUX-001",
      name: "VenuX Arena Night",
      venue: "VenuX Stadium",
      category: "sport",
      dateTime: expect.any(String),
      ticketPrice: expect.any(Number),
      seatsAvailable: expect.any(Number),
      seatingMode: "ASSIGNED",
      venueDetails: expect.any(Object),
      layout: {
        modelUrl: expect.any(String),
      },
      sections: expect.any(Array),
    });
  });

  it("sends the JWT and preserves the backend error shape", async () => {
    const fetchMock = vi.fn().mockResolvedValue(
      new Response(
        JSON.stringify({
          error: {
            code: "SEAT_TAKEN",
            message: "That seat is no longer available.",
            details: { eventSeatId: "seat-7" },
          },
        }),
        { status: 409, headers: { "Content-Type": "application/json" } },
      ),
    );
    vi.stubGlobal("fetch", fetchMock);
    const client = createApiClient({
      useMocks: false,
      apiBaseUrl: "http://localhost:3000",
      getToken: () => "test-jwt",
    });

    await expect(client.events.getDetail("event-1")).rejects.toMatchObject({
      code: "SEAT_TAKEN",
      message: "That seat is no longer available.",
      status: 409,
      details: { eventSeatId: "seat-7" },
    });
    expect(fetchMock).toHaveBeenCalledWith(
      "http://localhost:3000/api/events/event-1",
      expect.objectContaining({
        headers: expect.objectContaining({
          Authorization: "Bearer test-jwt",
        }),
      }),
    );
  });

  it("clears a stale session when the API returns 401 on the login screen", async () => {
    window.history.replaceState({}, "", "/login");
    useAuthStore.getState().setSession({
      token: "expired-token",
      user: { id: "user-1", email: "user@example.com", role: "USER" },
    });
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue(
        new Response(
          JSON.stringify({
            error: { code: "UNAUTHORIZED", message: "Please sign in." },
          }),
          { status: 401, headers: { "Content-Type": "application/json" } },
        ),
      ),
    );
    const client = createApiClient({
      useMocks: false,
      apiBaseUrl: "http://localhost:3000",
      getToken: () => useAuthStore.getState().token,
    });

    await expect(client.events.getDetail("event-1")).rejects.toMatchObject({
      status: 401,
    });
    expect(useAuthStore.getState().token).toBeNull();
  });
});
