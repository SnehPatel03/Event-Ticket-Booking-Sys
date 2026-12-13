import { render, screen, fireEvent } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { MemoryRouter } from "react-router-dom";

import LandingPage from "./LandingPage";

describe("landing page", () => {
  it("shows the event action and an admin-only create event action", () => {
    render(
      <MemoryRouter>
        <LandingPage isAdmin maxTickets={2} />
      </MemoryRouter>,
    );

    expect(screen.getByRole("heading", { name: /pick your seat in 3d/i })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /see events/i })).toHaveAttribute("href", "/events");
    expect(screen.getByRole("link", { name: /create event/i })).toHaveAttribute("href", "/admin/events");
  });

  it("shows the max ticket count in the interactive demo", () => {
    render(
      <MemoryRouter>
        <LandingPage maxTickets={1} />
      </MemoryRouter>,
    );

    fireEvent.click(screen.getByRole("button", { name: "Row A seat 1, free" }));
    fireEvent.click(screen.getByRole("button", { name: "Row A seat 2, free" }));

    expect(screen.getByText("Limit is 1 seats")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /admin sign in/i })).toHaveAttribute("href", "/login?redirect=/admin");
  });
});
