import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { act } from "react";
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

const { list, search } = vi.hoisted(() => ({
  list: vi.fn(),
  search: vi.fn(),
}));

vi.mock("../../api/client", () => ({
  apiClient: {
    events: {
      list,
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
  venueDetails: {
    id: "venue-1",
    name: "VenuX Arena",
  },
  layout: {
    modelUrl: "/models/arena.glb",
  },
  sections: [],
};

describe("events page", () => {
  beforeEach(() => {
    list.mockReset();
    search.mockReset();
  });

  it("uses the unfiltered events endpoint when there are no filters", async () => {
    list.mockResolvedValue({
      events: [event],
      pagination: { page: 1, totalPages: 1 },
    });
    renderEventsPage();

    expect(await screen.findByText("VenuX Arena Show")).toBeInTheDocument();
    expect(list).toHaveBeenCalledOnce();
    expect(search).not.toHaveBeenCalled();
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
    list.mockReturnValue(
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
        <EventCard event={{ ...event, seatsAvailable: 1, totalSeats: 10 }} />
      </MemoryRouter>,
    );

    expect(screen.getByText("1 seat left")).toHaveClass("text-amber-300");
    expect(screen.getAllByRole("meter").at(-1)).toHaveAttribute(
      "aria-valuenow",
      "10",
    );

    rerender(
      <MemoryRouter>
        <EventCard event={{ ...event, seatsAvailable: 0, totalSeats: 10 }} />
      </MemoryRouter>,
    );

    expect(screen.getByText("Sold out")).toBeInTheDocument();
  });

  it("marks an event in the past as started", () => {
    render(
      <MemoryRouter>
        <EventCard event={{ ...event, dateTime: "2020-01-01T10:00:00Z" }} />
      </MemoryRouter>,
    );

    expect(screen.getAllByText("Started")).toHaveLength(2);
  });

  it("debounces the search field into the URL", async () => {
    vi.useFakeTimers();
    search.mockResolvedValue({
      events: [event],
      pagination: { page: 1, totalPages: 1 },
    });
    renderEventsPage();

    fireEvent.change(screen.getByLabelText("Search"), {
      target: { value: "Stadium night" },
    });
    expect(screen.getByTestId("location")).toHaveTextContent("");

    await act(async () => {
      vi.advanceTimersByTime(350);
    });
    expect(screen.getByTestId("location")).toHaveTextContent("name=Stadium");
    vi.useRealTimers();
  });

  it("clears all filters from the URL", async () => {
    list.mockResolvedValue({
      events: [event],
      pagination: { page: 1, totalPages: 1 },
    });
    search.mockResolvedValue({
      events: [event],
      pagination: { page: 1, totalPages: 1 },
    });
    renderEventsPage("/events?name=VenuX&minPrice=10");

    fireEvent.click(screen.getByRole("button", { name: "Clear filters" }));

    await waitFor(() => {
      expect(screen.getByTestId("location")).toHaveTextContent("");
    });
    expect(list).toHaveBeenCalled();
  });

  it("syncs price filters and resets the page", async () => {
    search.mockResolvedValue({
      events: [event],
      pagination: { page: 1, totalPages: 1 },
    });
    renderEventsPage("/events?category=concert&page=2");

    fireEvent.change(screen.getByLabelText("Minimum price"), {
      target: { value: "40" },
    });

    await waitFor(() => {
      expect(screen.getByTestId("location")).toHaveTextContent("category=concert");
      expect(screen.getByTestId("location")).toHaveTextContent("minPrice=40");
      expect(screen.getByTestId("location")).not.toHaveTextContent("page=2");
    });
  });

  it("sends date-only filters as inclusive API date-time bounds", async () => {
    search.mockResolvedValue({
      events: [event],
      pagination: { page: 1, totalPages: 1 },
    });
    renderEventsPage("/events?dateFrom=2030-01-01&dateTo=2030-01-02");

    await waitFor(() => {
      expect(search).toHaveBeenCalledWith(
        expect.objectContaining({
          dateFrom: "2030-01-01T00:00:00.000Z",
          dateTo: "2030-01-02T23:59:59.999Z",
        }),
      );
    });
  });
});
