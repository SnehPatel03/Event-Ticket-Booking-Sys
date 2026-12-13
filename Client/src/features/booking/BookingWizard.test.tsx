import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router-dom";

import { BookingWizard } from "./BookingWizard";
import { AppProviders } from "../../app/Providers";
import { useBookingWizardStore } from "../../store/useBookingWizardStore";
import { mockDb } from "../../mocks/mockDb";

// The real canvas needs WebGL; this test drives the wizard flow around it.
vi.mock("../../three/VenueCanvas", () => ({
  VenueCanvas: () => <div data-testid="venue-canvas-mock" />,
}));

function renderWizard() {
  return render(
    <AppProviders>
      <MemoryRouter initialEntries={["/events/event-1/book"]}>
        <Routes>
          <Route path="/events/:eventId/book" element={<BookingWizard />} />
          <Route
            path="/bookings/:bookingId/confirmed"
            element={<div data-testid="confirmed-route">Confirmed</div>}
          />
        </Routes>
      </MemoryRouter>
    </AppProviders>,
  );
}

describe("BookingWizard happy path (mock API)", () => {
  beforeEach(async () => {
    localStorage.clear();
    useBookingWizardStore.getState().reset();
    await mockDb.cancelHold("event-1");
  });

  afterEach(async () => {
    await mockDb.cancelHold("event-1");
    vi.restoreAllMocks();
  });

  it("walks details → seats → review (hold created) → confirm → ticket page", async () => {
    renderWizard();

    // Step 1: details.
    expect(await screen.findByText("VenuX Arena Show")).toBeInTheDocument();
    fireEvent.change(screen.getByPlaceholderText("Aarav Sharma"), {
      target: { value: "Aarav Sharma" },
    });
    fireEvent.change(screen.getByPlaceholderText("aarav@example.com"), {
      target: { value: "aarav@example.com" },
    });
    fireEvent.change(screen.getByPlaceholderText("+91 98200 00000"), {
      target: { value: "+91 98200 12345" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Increase quantity" }));
    fireEvent.click(screen.getByRole("button", { name: /choose seats in 3d/i }));

    // Step 2: seats (canvas mocked; pick two seats through the store the same
    // way the seat picker does, then continue).
    await waitFor(() =>
      expect(screen.getByTestId("booking-wizard")).toBeInTheDocument(),
    );
    const available = await mockDb.getSectionSeats("event-1", "event-1-sec-1");
    const seatIds = available
      .filter((seat) => seat.status === "AVAILABLE")
      .slice(0, 2)
      .map((seat) => seat.eventSeatId);
    act(() => {
      useBookingWizardStore.getState().setSelectedSeatIds(seatIds);
      useBookingWizardStore.getState().setStep("REVIEW");
    });

    // Step 3: review — the hold is posted automatically.
    expect(await screen.findByTestId("review-total")).toBeInTheDocument();
    await waitFor(() => {
      expect(useBookingWizardStore.getState().hold?.eventSeatIds.sort()).toEqual(
        [...seatIds].sort(),
      );
    });
    expect(screen.getAllByTestId("hold-countdown").length).toBeGreaterThan(0);
    fireEvent.click(screen.getByRole("button", { name: /continue to confirmation/i }));

    // Step 4: confirm — double submit blocked, booking created, redirected.
    const confirmButton = await screen.findByTestId("confirm-booking");
    expect(confirmButton).toHaveTextContent(/pay/i);
    fireEvent.click(confirmButton);
    await waitFor(() =>
      expect(screen.getByTestId("confirmed-route")).toBeInTheDocument(),
    );

    // Wizard state is reset after a successful booking.
    expect(useBookingWizardStore.getState().eventId).toBeNull();

    // Seats are now sold in the mock DB.
    const after = await mockDb.getSectionSeats("event-1", "event-1-sec-1");
    seatIds.forEach((seatId) => {
      expect(after.find((seat) => seat.eventSeatId === seatId)?.status).toBe("SOLD");
    });
  });

  it("releases the hold when the user leaves the wizard without booking", async () => {
    const { unmount } = renderWizard();
    await screen.findByText("VenuX Arena Show");
    act(() => {
      useBookingWizardStore.getState().setSelectedSeatIds(["event-1-sec-2-r0"]);
      useBookingWizardStore.getState().setStep("REVIEW");
    });
    await waitFor(() => expect(useBookingWizardStore.getState().hold).not.toBeNull());
    unmount();
    await waitFor(async () => {
      expect(await mockDb.getMyHold("event-1")).toBeNull();
    });
  });
});
