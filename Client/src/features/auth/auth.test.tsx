import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { LoginPage } from "./LoginPage";
import { RegisterPage } from "./RegisterPage";
import { useAuthStore } from "../../store/auth";

const { login, register } = vi.hoisted(() => ({
  login: vi.fn(),
  register: vi.fn(),
}));

vi.mock("../../api/client", () => ({
  apiClient: {
    auth: {
      login,
      register,
    },
  },
}));

function renderAuthPage(component: React.ReactNode) {
  return render(
    <MemoryRouter initialEntries={["/login"]}>
      <Routes>
        <Route path="/login" element={component} />
        <Route path="/register" element={component} />
        <Route path="/events" element={<div>Events page</div>} />
      </Routes>
    </MemoryRouter>,
  );
}

describe("auth pages", () => {
  beforeEach(() => {
    login.mockReset();
    register.mockReset();
    useAuthStore.getState().clearSession();
  });

  it("shows inline login validation errors", async () => {
    renderAuthPage(<LoginPage />);

    fireEvent.click(
      screen.getAllByRole("button", { name: /sign in/i }).at(-1)!,
    );

    expect(await screen.findByText(/valid email/i)).toBeInTheDocument();
    expect(screen.getByText(/at least 8 characters/i)).toBeInTheDocument();
  });

  it("shows loading and a success toast after login", async () => {
    let resolveLogin!: (value: {
      token: string;
      user: { id: string; email: string; role: "ADMIN" };
    }) => void;
    login.mockReturnValue(
      new Promise((resolve) => {
        resolveLogin = resolve;
      }),
    );

    renderAuthPage(<LoginPage />);
    fireEvent.change(screen.getAllByLabelText(/email/i).at(-1)!, {
      target: { value: "user@example.com" },
    });
    fireEvent.change(screen.getAllByLabelText(/^password/i).at(-1)!, {
      target: { value: "Password123!" },
    });
    fireEvent.click(
      screen.getAllByRole("button", { name: /sign in/i }).at(-1)!,
    );

    expect(
      screen.getByRole("button", { name: /signing in/i }),
    ).toBeDisabled();

    resolveLogin({
      token: "jwt-token",
      user: {
        id: "user-id",
        email: "user@example.com",
        role: "ADMIN",
      },
    });

    await waitFor(() => {
      expect(screen.getByText(/welcome back/i)).toBeInTheDocument();
    });
  });

  it("shows inline register validation errors", async () => {
    renderAuthPage(<RegisterPage />);

    fireEvent.click(screen.getByRole("button", { name: /create account/i }));

    expect(await screen.findByText(/valid email/i)).toBeInTheDocument();
    expect(
      screen.getAllByText(/at least 8 characters/i).at(-1),
    ).toBeInTheDocument();
  });

  it("shows an API login failure without creating a session", async () => {
    login.mockRejectedValue(new Error("Email or password is incorrect."));
    renderAuthPage(<LoginPage />);
    fireEvent.change(screen.getAllByLabelText(/email/i).at(-1)!, {
      target: { value: "user@example.com" },
    });
    fireEvent.change(screen.getAllByLabelText(/^password/i).at(-1)!, {
      target: { value: "Password123!" },
    });

    fireEvent.click(screen.getAllByRole("button", { name: /sign in/i }).at(-1)!);

    expect(
      await screen.findByText("Email or password is incorrect."),
    ).toBeInTheDocument();
    expect(useAuthStore.getState().token).toBeNull();
  });
});
