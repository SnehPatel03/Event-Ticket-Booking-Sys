import { beforeEach, describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";

import { DetailsStep } from "./DetailsStep";
import { useBookingWizardStore } from "../../../store/useBookingWizardStore";
import type { EventSummary } from "../../events/types";

const event: EventSummary = {
  id: "event-1",
  eventCode: "EVT-1",
  name: "VenuX Arena Show",
  venue: "VenuX Arena",
  category: "concert",
  dateTime: "2030-07-18T14:00:00Z",
  ticketPrice: 2200,
  seatsAvailable: 10,
  seatingMode: "ASSIGNED",
  imageUrl: "",
  venueDetails: {
    id: "venue-1",
    name: "VenuX Arena",
    city: "Mumbai",
    address: "1 Future Avenue",
    venueType: "STADIUM",
  },
  layout: { modelUrl: null },
  sections: [
    {
      id: "sec-1",
      name: "Section 101",
      order: 1,
      cameraPosition: { x: 0, y: 8, z: 20 },
      cameraTarget: { x: 0, y: 2, z: 0 },
      priceFrom: 2200,
    },
  ],
};

describe("DetailsStep", () => {
  beforeEach(() => {
    useBookingWizardStore.getState().reset();
  });

  it("enforces the 6-ticket cap in the quantity stepper", () => {
    render(<DetailsStep event={event} onCompleted={() => undefined} />);
    const increase = screen.getByRole("button", { name: "Increase quantity" });
    for (let i = 0; i < 10; i += 1) {
      fireEvent.click(increase);
    }
    expect(screen.getByTestId("quantity-value").textContent).toBe("6");
  });

  it("caps the stepper at seats available when fewer than 6 remain", () => {
    render(
      <DetailsStep
        event={{ ...event, seatsAvailable: 3 }}
        onCompleted={() => undefined}
      />,
    );
    const increase = screen.getByRole("button", { name: "Increase quantity" });
    for (let i = 0; i < 10; i += 1) {
      fireEvent.click(increase);
    }
    expect(screen.getByTestId("quantity-value").textContent).toBe("3");
  });

  it("shows validation errors and blocks continuation until valid", async () => {
    const onCompleted = vi.fn();
    render(<DetailsStep event={event} onCompleted={onCompleted} />);
    fireEvent.click(screen.getByRole("button", { name: /choose seats in 3d/i }));
    expect(await screen.findByText(/enter your full name/i)).toBeInTheDocument();
    expect(onCompleted).not.toHaveBeenCalled();
  });

  it("stores valid details and moves on", async () => {
    const onCompleted = vi.fn();
    render(<DetailsStep event={event} onCompleted={onCompleted} />);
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

    await waitFor(() => expect(onCompleted).toHaveBeenCalledTimes(1));
    expect(useBookingWizardStore.getState().details).toMatchObject({
      name: "Aarav Sharma",
      email: "aarav@example.com",
      quantity: 2,
    });
  });
});
