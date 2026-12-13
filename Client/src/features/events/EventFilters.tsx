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

  useEffect(() => {
    setName(params.get("name") ?? "");
  }, [params]);

  function updateParam(key: string, value: string) {
    const next = new URLSearchParams(params);
    if (value) {
      next.set(key, value);
    } else {
      next.delete(key);
    }
    setParams(next);
  }

  return (
    <section className="grid gap-4 rounded-2xl border border-white/10 bg-navy-900/70 p-4 md:grid-cols-4">
      <label className="flex flex-col gap-2 text-sm text-slate-300">
        Search
        <input
          className="rounded-lg border border-white/10 bg-navy-950 px-3 py-2 text-white"
          value={name}
          onChange={(event) => setName(event.target.value)}
          onBlur={() => updateParam("name", name)}
          placeholder="Event name"
        />
      </label>

      <label className="flex flex-col gap-2 text-sm text-slate-300">
        Venue
        <select
          className="rounded-lg border border-white/10 bg-navy-950 px-3 py-2 text-white"
          value={params.get("venue") ?? ""}
          onChange={(event) => updateParam("venue", event.target.value)}
        >
          <option value="">All venues</option>
          <option value="VenuX Arena">VenuX Arena</option>
        </select>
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
      </div>
    </section>
  );
}
