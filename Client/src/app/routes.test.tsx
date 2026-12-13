import { render, screen } from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { beforeEach, describe, expect, it } from "vitest";

import { useAuthStore } from "../store/auth";
import { AdminRoute } from "./AdminRoute";
import { ProtectedRoute } from "./ProtectedRoute";

function renderRoutes(initialEntry = "/protected") {
  window.history.pushState({}, "", initialEntry);
  return render(
    <MemoryRouter initialEntries={[initialEntry]}>
      <Routes>
        <Route path="/login" element={<div>Login page</div>} />
        <Route path="/events" element={<div>Events page</div>} />
        <Route
          path="/protected"
          element={
            <ProtectedRoute>
              <div>Protected content</div>
            </ProtectedRoute>
          }
        />
        <Route
          path="/admin"
          element={
            <AdminRoute>
              <div>Admin content</div>
            </AdminRoute>
          }
        />
      </Routes>
    </MemoryRouter>,
  );
}

describe("route guards", () => {
  beforeEach(() => {
    useAuthStore.getState().clearSession();
  });

  it("redirects unauthenticated users to login", async () => {
    renderRoutes("/admin");

    expect(await screen.findByText("Login page")).toBeInTheDocument();
  });

  it("allows an authenticated user into protected routes", () => {
    useAuthStore.getState().setSession({
      token: "jwt-token",
      user: {
        id: "user-id",
        email: "user@example.com",
        role: "USER",
      },
    });
    window.history.pushState({}, "", "/protected");
    renderRoutes();

    expect(screen.getByText("Protected content")).toBeInTheDocument();
  });

  it("redirects non-admin users away from admin routes", async () => {
    useAuthStore.getState().setSession({
      token: "jwt-token",
      user: {
        id: "user-id",
        email: "user@example.com",
        role: "USER",
      },
    });
    renderRoutes("/admin");

    expect(await screen.findByText("Events page")).toBeInTheDocument();
  });
});
