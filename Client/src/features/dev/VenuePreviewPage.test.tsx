import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

vi.mock("../../three/VenueCanvas", () => ({
  VenueCanvas: ({ venueType }: { venueType: string }) => (
    <div data-testid="venue-canvas">{venueType}</div>
  ),
}));

import { VenuePreviewPage } from "./VenuePreviewPage";

describe("VenuePreviewPage", () => {
  it("lets a developer preview each venue scene from mock data", async () => {
    render(<VenuePreviewPage />);

    expect(
      screen.getByRole("heading", { name: /venue scene preview/i }),
    ).toBeInTheDocument();
    expect(await screen.findByTestId("venue-canvas")).toHaveTextContent("STADIUM");

    fireEvent.click(screen.getByRole("tab", { name: /auditorium/i }));
    await waitFor(() =>
      expect(screen.getByTestId("venue-canvas")).toHaveTextContent("AUDITORIUM"),
    );

    fireEvent.click(screen.getByRole("tab", { name: /theatre/i }));
    await waitFor(() =>
      expect(screen.getByTestId("venue-canvas")).toHaveTextContent("THEATRE"),
    );
  });
});
