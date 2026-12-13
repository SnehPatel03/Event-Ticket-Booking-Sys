import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import {
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/react";
import {
  MemoryRouter,
  Route,
  Routes,
  useLocation,
} from "react-router-dom";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { EventCard } from "./EventCard";
import { EventsPage } from "./EventsPage";

const { search } = vi.hoisted(() => ({
  search: vi.fn(),
}));

vi.mock("../../api/client", () => ({
  apiClient: {
    events: {
      search,
    },
  },
}));

function LocationProbe() {
  const location = useLocation();
  return <div data-testid="location">{location.search}</div>;
}

function renderEventsPage(initialEntry = "/events") {
  const queryClient = new QueryClient({
    defaultOptions: {
      queries: {
        retry: false,
      },
    },
  });

  return render(
    <QueryClientProvider client={queryClient}>
      <MemoryRouter initialEntries={[initialEntry]}>
        <LocationProbe />
        <Routes>
          <Route path="/events" element={<EventsPage />} />
          <Route path="/events/:eventId" element={<div>Event detail</div>} />
        </Routes>
      </MemoryRouter>
    </QueryClientProvider>,
  );
}

const event = {
  id: "event-1",
  eventCode: "EVT-VENUX-001",
  name: "VenuX Arena Show",
  category: "concert",
  dateTime: "2030-01-01T10:00:00Z",
  venue: "VenuX Arena",
  ticketPrice: 25,
  seatsAvailable: 10,
  seatingMode: "ASSIGNED" as const,
  imageUrl: "",
  venueDetails: {
    id: "venue-1",
    name: "VenuX Arena",
    city: "Mumbai",
    address: "1 Future Avenue",
    venueType: "STADIUM" as const,
  },
  layout: {
    modelUrl: "/models/arena.glb",
  },
  sections: [],
};

describe("events page", () => {
  beforeEach(() => {
    search.mockReset();
  });

  it("loads URL query filters and syncs category changes", async () => {
    search.mockResolvedValue({
      events: [event],
      pagination: {
        page: 1,
        totalPages: 1,
      },
    });
    renderEventsPage("/events?name=VenuX&category=concert");

    await waitFor(() => {
      expect(search).toHaveBeenCalledWith(
        expect.objectContaining({
          name: "VenuX",
          category: "concert",
        }),
      );
    });

    fireEvent.click(screen.getByRole("button", { name: "Sports" }));

    await waitFor(() => {
      expect(screen.getByTestId("location")).toHaveTextContent(
        "category=sports",
      );
    });
  });

  it("shows loading skeletons and an empty state", async () => {
    let resolveSearch!: (value: {
      events: typeof event[];
      pagination: { page: number; totalPages: number };
    }) => void;
    search.mockReturnValue(
      new Promise((resolve) => {
        resolveSearch = resolve;
      }),
    );
    renderEventsPage();

    expect(screen.getAllByTestId("event-card-skeleton")).not.toHaveLength(0);

    resolveSearch({
      events: [],
      pagination: {
        page: 1,
        totalPages: 1,
      },
    });

    expect(await screen.findByText(/no events found/i)).toBeInTheDocument();
  });

  it("navigates to event detail from the card", async () => {
    render(
      <MemoryRouter initialEntries={["/events"]}>
        <Routes>
          <Route
            path="/events"
            element={<EventCard event={event} />}
          />
          <Route path="/events/:eventId" element={<div>Event detail</div>} />
        </Routes>
      </MemoryRouter>,
    );

    fireEvent.click(
      screen.getAllByRole("link", { name: /view venuX arena show/i }).at(-1)!,
    );

    expect(await screen.findByText("Event detail")).toBeInTheDocument();
  });

  it("shows a warning meter below 20% and sold out at zero", () => {
    const { rerender } = render(
      <MemoryRouter>
        <EventCard event={{ ...event, seatsAvailable: 1 }} />
      </MemoryRouter>,
    );

    expect(screen.getByText("1 seat left")).toHaveClass("text-amber-300");
    expect(screen.getAllByRole("meter").at(-1)).toHaveAttribute(
      "aria-valuenow",
      "1",
    );

    rerender(
      <MemoryRouter>
        <EventCard event={{ ...event, seatsAvailable: 0 }} />
      </MemoryRouter>,
    );

    expect(screen.getByText("Sold out")).toBeInTheDocument();
  });
});
