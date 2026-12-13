import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import { mockDb } from "../../../mocks/mockDb";
import { useBookingWizardStore } from "../../../store/useBookingWizardStore";
import { GAOverviewStep } from "./SeatStep";

vi.mock("../../../three/VenueCanvas", () => ({
  VenueCanvas: () => <div data-testid="venue-canvas-mock" />,
}));

afterEach(() => {
  cleanup();
  useBookingWizardStore.getState().reset();
});

describe("general admission section pricing", () => {
  it("uses the selected section price in the summary", async () => {
    const event = await mockDb.getEvent("event-2");
    useBookingWizardStore.getState().setDetails({
      name: "",
      email: "",
      phone: "",
      quantity: 3,
    });

    render(<GAOverviewStep event={event} onContinue={() => {}} />);
    fireEvent.click(screen.getByRole("button", { name: /centre.*from ₹1,800/i }));

    expect(screen.getByText(/3 × ₹1,800 general admission · Centre area/i)).toBeInTheDocument();
  });
});
