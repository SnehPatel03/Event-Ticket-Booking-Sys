import { useEffect, useState } from "react";

import { useSearchParams } from "react-router-dom";

const categories = [
  "concert",
  "conference",
  "sports",
  "theatre",
] as const;

export function EventFilters() {
  const [params, setParams] = useSearchParams();
  const [name, setName] = useState(params.get("name") ?? "");
  const searchParam = params.get("name") ?? "";

  useEffect(() => {
    setName(searchParam);
  }, [searchParam]);

  useEffect(() => {
    if (name === searchParam) return;
    const timeout = window.setTimeout(() => {
      const next = new URLSearchParams(params);
      if (name.trim()) next.set("name", name.trim());
      else next.delete("name");
      next.delete("page");
      setParams(next);
    }, 350);
    return () => window.clearTimeout(timeout);
  }, [name, params, searchParam, setParams]);

  function updateParam(key: string, value: string) {
    const next = new URLSearchParams(params);
    if (value) {
      next.set(key, value);
    } else {
      next.delete(key);
    }
    next.delete("page");
    setParams(next);
  }

  function clearFilters() {
    setName("");
    setParams(new URLSearchParams());
  }

  const hasFilters = [...params.keys()].some((key) => key !== "page");

  return (
    <section className="grid gap-4 rounded-2xl border border-white/10 bg-navy-900/70 p-4 md:grid-cols-4">
      <label className="flex flex-col gap-2 text-sm text-slate-300">
        Search
        <input
          type="search"
          className="rounded-lg border border-white/10 bg-navy-950 px-3 py-2 text-white"
          value={name}
          onChange={(event) => setName(event.target.value)}
          placeholder="Event name"
        />
      </label>

      <label className="flex flex-col gap-2 text-sm text-slate-300">
        Venue
        <input
          type="text"
          className="rounded-lg border border-white/10 bg-navy-950 px-3 py-2 text-white"
          value={params.get("venue") ?? ""}
          onChange={(event) => updateParam("venue", event.target.value)}
          placeholder="All venues"
        />
      </label>

      <label className="flex flex-col gap-2 text-sm text-slate-300">
        Date from
        <input
          type="date"
          className="rounded-lg border border-white/10 bg-navy-950 px-3 py-2 text-white"
          value={params.get("dateFrom") ?? ""}
          onChange={(event) =>
            updateParam("dateFrom", event.target.value)
          }
        />
      </label>

      <label className="flex flex-col gap-2 text-sm text-slate-300">
        Date to
        <input
          type="date"
          className="rounded-lg border border-white/10 bg-navy-950 px-3 py-2 text-white"
          value={params.get("dateTo") ?? ""}
          onChange={(event) => updateParam("dateTo", event.target.value)}
        />
      </label>

      <label className="flex flex-col gap-2 text-sm text-slate-300">
        Minimum price
        <input
          type="number"
          min="0"
          step="0.01"
          className="rounded-lg border border-white/10 bg-navy-950 px-3 py-2 text-white"
          value={params.get("minPrice") ?? ""}
          onChange={(event) => updateParam("minPrice", event.target.value)}
          placeholder="₹0"
        />
      </label>

      <label className="flex flex-col gap-2 text-sm text-slate-300">
        Maximum price
        <input
          type="number"
          min="0"
          step="0.01"
          className="rounded-lg border border-white/10 bg-navy-950 px-3 py-2 text-white"
          value={params.get("maxPrice") ?? ""}
          onChange={(event) => updateParam("maxPrice", event.target.value)}
          placeholder="No limit"
        />
      </label>

      <div className="flex flex-wrap gap-2 md:col-span-4">
        {categories.map((category) => (
          <button
            key={category}
            type="button"
            className={`rounded-full px-4 py-2 text-sm capitalize ${
              params.get("category") === category
                ? "bg-teal-400 text-navy-950"
                : "border border-white/10 text-slate-300"
            }`}
            aria-pressed={params.get("category") === category}
            onClick={() =>
              updateParam(
                "category",
                params.get("category") === category ? "" : category,
              )
            }
          >
            {category === "theatre"
              ? "Theatre"
              : category.charAt(0).toUpperCase() + category.slice(1)}
          </button>
        ))}
        {hasFilters && (
          <button
            type="button"
            onClick={clearFilters}
            className="rounded-full border border-white/10 px-4 py-2 text-sm text-slate-300 hover:text-white"
          >
            Clear filters
          </button>
        )}
      </div>
    </section>
  );
}
