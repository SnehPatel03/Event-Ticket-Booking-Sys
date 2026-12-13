import { useQuery } from "@tanstack/react-query";
import { useSearchParams } from "react-router-dom";

import { apiClient } from "../../api/client";

import { EmptyState } from "./EmptyState";
import { EventCard } from "./EventCard";
import { EventCardSkeleton } from "./EventCardSkeleton";
import { EventFilters } from "./EventFilters";
import { Pagination } from "./Pagination";

export function EventsPage() {
  const [params, setParams] = useSearchParams();
  const page = Number(params.get("page") ?? "1");
  const adminsOnlyNotice = params.get("notice") === "admins-only";
  const query = useQuery({
    queryKey: ["events", Object.fromEntries(params)],
    queryFn: () =>
      apiClient.events.search({
        name: params.get("name") ?? undefined,
        category: params.get("category") ?? undefined,
        venue: params.get("venue") ?? undefined,
        dateFrom: params.get("dateFrom") ?? undefined,
        dateTo: params.get("dateTo") ?? undefined,
        minPrice: params.get("minPrice")
          ? Number(params.get("minPrice"))
          : undefined,
        maxPrice: params.get("maxPrice")
          ? Number(params.get("maxPrice"))
          : undefined,
        page,
      }),
  });

  function setPage(nextPage: number) {
    const next = new URLSearchParams(params);
    next.set("page", String(nextPage));
    setParams(next);
  }

  return (
    <main className="mx-auto max-w-7xl space-y-8 px-4 py-10">
      {adminsOnlyNotice && (
        <p role="status" className="border-[3px] border-ink bg-primary px-4 py-3 font-bold text-ink shadow-brutal">
          Admins only. You&apos;ve been returned to the events page.
        </p>
      )}
      <section className="space-y-4">
        <p className="text-sm font-semibold uppercase tracking-[0.3em] text-teal-300">
          VenuX
        </p>
        <h1 className="max-w-3xl text-4xl font-black tracking-tight text-white md:text-6xl">
          Find your next live experience.
        </h1>
      </section>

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
      ) : (
        <EmptyState />
      )}
    </main>
  );
}
