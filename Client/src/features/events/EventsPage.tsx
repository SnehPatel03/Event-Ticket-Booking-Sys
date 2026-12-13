import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { useSearchParams } from "react-router-dom";

import { apiClient } from "../../api/client";

import { EmptyState } from "./EmptyState";
import { EventCard } from "./EventCard";
import { EventCardSkeleton } from "./EventCardSkeleton";
import { EventFilters } from "./EventFilters";
import { HeroSection } from "./HeroSection";
import { Pagination } from "./Pagination";

const filterKeys = [
  "name",
  "category",
  "venue",
  "dateFrom",
  "dateTo",
  "minPrice",
  "maxPrice",
] as const;

function getFilters(params: URLSearchParams) {
  const dateFrom = params.get("dateFrom") ?? undefined;
  const dateTo = params.get("dateTo") ?? undefined;
  return {
    name: params.get("name") ?? undefined,
    category: params.get("category") ?? undefined,
    venue: params.get("venue") ?? undefined,
    dateFrom: dateFrom ? toApiDateBound(dateFrom, false) : undefined,
    dateTo: dateTo ? toApiDateBound(dateTo, true) : undefined,
    minPrice: params.has("minPrice") ? Number(params.get("minPrice")) : undefined,
    maxPrice: params.has("maxPrice") ? Number(params.get("maxPrice")) : undefined,
    page: Number(params.get("page") ?? "1"),
  };
}

function toApiDateBound(value: string, endOfDay: boolean) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return value;
  return `${value}T${endOfDay ? "23:59:59.999" : "00:00:00.000"}Z`;
}

export function EventsPage() {
  const [params, setParams] = useSearchParams();
  const page = Number(params.get("page") ?? "1");
  const filters = getFilters(params);
  const hasFilters = filterKeys.some((key) => params.has(key));
  const query = useQuery({
    queryKey: ["events", Object.fromEntries(params)],
    queryFn: () =>
      hasFilters ? apiClient.events.search(filters) : apiClient.events.list(),
    placeholderData: keepPreviousData,
  });

  function setPage(nextPage: number) {
    const next = new URLSearchParams(params);
    next.set("page", String(nextPage));
    setParams(next);
  }

  return (
    <main className="mx-auto max-w-7xl space-y-8 px-4 py-10">
      <HeroSection />

      <EventFilters />

      {query.isLoading ? (
        <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 6 }, (_, index) => (
            <EventCardSkeleton key={index} />
          ))}
        </div>
      ) : query.data?.events.length ? (
        <>
          <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
            {query.data.events.map((event, index) => (
              <EventCard key={event.id} event={event} index={index} />
            ))}
          </div>
          <Pagination
            page={query.data.pagination.page}
            totalPages={query.data.pagination.totalPages}
            onPageChange={setPage}
          />
        </>
      ) : query.isError ? (
        <div
          role="alert"
          className="rounded-2xl border border-red-400/20 bg-red-400/5 p-8 text-center"
        >
          <h2 className="text-xl font-bold text-white">Events couldn’t load</h2>
          <p className="mt-2 text-slate-300">Please check your connection and try again.</p>
          <button
            type="button"
            onClick={() => void query.refetch()}
            className="mt-4 rounded-lg bg-amber-400 px-4 py-2 font-semibold text-navy-950"
          >
            Try again
          </button>
        </div>
      ) : (
        <EmptyState />
      )}
    </main>
  );
}
