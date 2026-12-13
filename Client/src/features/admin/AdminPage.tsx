import { Suspense, lazy, useMemo, useState } from "react";
import type { FormEvent } from "react";
import { Link } from "react-router-dom";
import { useForm } from "react-hook-form";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";

import { apiClient, useMocks } from "../../api/client";
import { formatCurrency } from "../../lib/format";
import {
  autoSectionNames,
  deriveSeatingPlan,
  layoutVenue,
  sectionCameraPlacement,
} from "../../lib/venueGeometry";
import type { EventSummary, VenueType } from "../events/types";
import { useToast } from "../../app/Providers";
import type { ApiError } from "../../lib/apiError";

const VenueCanvas = lazy(() =>
  import("../../three/VenueCanvas").then((module) => ({ default: module.VenueCanvas })),
);

const createEventSchema = z.object({
  name: z.string().trim().min(3, "Give the event a name."),
  category: z.string().min(1),
  dateTime: z
    .string()
    .min(1, "Pick a date and time.")
    .refine((value) => Number.isFinite(Date.parse(value)), "Invalid date."),
  ticketPrice: z.number({ message: "Enter a price." }).int().min(1, "Price must be at least ₹1."),
  seatingMode: z.enum(["ASSIGNED", "GENERAL_ADMISSION"]),
  venueType: z.enum(["STADIUM", "AUDITORIUM", "THEATRE"]),
  venueName: z.string().trim().min(2, "Venue name is required."),
  venueCity: z.string().trim().min(2, "City is required."),
  venueAddress: z.string().trim().min(4, "Address is required."),
  sectionCount: z
    .number({ message: "Enter the section count." })
    .int()
    .min(1, "At least 1 section.")
    .max(40, "At most 40 sections."),
  totalSeats: z
    .number({ message: "Enter the total seats." })
    .int()
    .min(2, "At least 2 seats.")
    .max(40_000, "At most 40,000 seats."),
});

type CreateEventValues = z.infer<typeof createEventSchema>;

const CATEGORIES = ["concert", "sports", "conference", "theatre", "comedy"];

/**
 * Admin venue builder: choose the venue type, enter total seats and the
 * number of sections, and the 3D model regenerates live to match — the same
 * layout engine that drives the customer-facing picker. Every seat keeps a
 * real physical label (Section 104 · Row B · Seat 3).
 */
export function AdminPage() {
  const { showToast } = useToast();
  const [createdEventId, setCreatedEventId] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const {
    register,
    handleSubmit,
    watch,
    formState: { errors },
  } = useForm<CreateEventValues>({
    resolver: zodResolver(createEventSchema),
    defaultValues: {
      name: "",
      category: "concert",
      dateTime: "2030-06-15T18:00",
      ticketPrice: 2000,
      seatingMode: "ASSIGNED",
      venueType: "STADIUM",
      venueName: "VenuX Arena",
      venueCity: "Mumbai",
      venueAddress: "1 Future Avenue, Bandra Kurla Complex",
      sectionCount: 16,
      totalSeats: 1800,
    },
  });

  const values = watch();
  const venueType = values.venueType as VenueType;
  const sectionCount = Number(values.sectionCount) || 1;
  const totalSeats = Number(values.totalSeats) || 2;
  const assigned = values.seatingMode === "ASSIGNED";

  // Live layout preview from the exact same engine the picker uses.
  const plan = useMemo(
    () => deriveSeatingPlan(venueType, sectionCount, totalSeats),
    [venueType, sectionCount, totalSeats],
  );

  const previewEvent = useMemo<EventSummary>(() => {
    const names = autoSectionNames(venueType, sectionCount, plan.sectionsByTier);
    const sections = names.map((name, index) => ({
      id: `preview-sec-${index + 1}`,
      name,
      order: index + 1,
      cameraPosition: { x: 0, y: 0, z: 0 },
      cameraTarget: { x: 0, y: 0, z: 0 },
      priceFrom: Number(values.ticketPrice) || 1000,
    }));
    const layout = layoutVenue(venueType, sections, plan);
    sections.forEach((section) => {
      const geometry = layout.sections.get(section.id);
      if (!geometry) return;
      const camera = sectionCameraPlacement(geometry);
      section.cameraPosition = camera.position;
      section.cameraTarget = camera.target;
    });
    return {
      id: "preview-event",
      eventCode: "PREVIEW",
      name: values.name?.trim() || "Your event",
      venue: values.venueName || "Preview venue",
      category: values.category,
      dateTime: Date.parse(values.dateTime) ? values.dateTime : new Date().toISOString(),
      ticketPrice: Number(values.ticketPrice) || 1000,
      seatsAvailable: assigned ? plan.actualTotalSeats : totalSeats,
      seatingMode: assigned ? "ASSIGNED" : "GENERAL_ADMISSION",
      imageUrl: "",
      venueDetails: {
        id: "preview-venue",
        name: values.venueName || "Preview venue",
        city: values.venueCity || "Mumbai",
        address: values.venueAddress || "",
        venueType,
      },
      layout: { modelUrl: null },
      sections,
    };
  }, [venueType, sectionCount, plan, values.name, values.venueName, values.venueCity,
      values.venueAddress, values.category, values.dateTime, values.ticketPrice,
      assigned, totalSeats]);

  const onSubmit = handleSubmit(async (form) => {
    setSubmitting(true);
    try {
      const event = await apiClient.admin.createEvent({
        name: form.name,
        category: form.category,
        dateTime: new Date(form.dateTime).toISOString(),
        ticketPrice: form.ticketPrice,
        seatingMode: form.seatingMode,
        venue: {
          name: form.venueName,
          city: form.venueCity,
          address: form.venueAddress,
          venueType: form.venueType,
        },
        sectionCount: form.sectionCount,
        totalSeats: form.totalSeats,
      });
      setCreatedEventId(event.id);
      showToast(`"${event.name}" is live with ${event.seatsAvailable.toLocaleString("en-IN")} seats.`);
    } catch (error) {
      showToast((error as ApiError).message ?? "Could not create the event.");
    } finally {
      setSubmitting(false);
    }
  });

  const activeTiers = plan.sectionsByTier.filter((count) => count > 0);
  const tierSummary = plan.sectionsByTier
    .map((sectionsInTier, tier) =>
      sectionsInTier === 0
        ? null
        : `${sectionsInTier} × (${plan.rowsByTier[tier]} rows · ${plan.seatsPerRowByTier[tier]} seats/row)`,
    )
    .filter(Boolean)
    .join("  +  ");
  const matchesTarget =
    Math.abs(plan.actualTotalSeats - totalSeats) <= Math.max(2, totalSeats * 0.02);

  return (
    <div className="mx-auto max-w-6xl px-4 py-8" data-testid="admin-page">
      <header className="mb-6">
        <h1 className="text-xl font-bold text-slate-100">Create an event</h1>
        <p className="mt-1 text-sm text-slate-400">
          Pick the venue type and capacity — the 3D model, sections and every
          seat label (Section · Row · Seat) are generated to match.
        </p>
      </header>

      {createdEventId && (
        <div className="mb-6 flex flex-wrap items-center gap-3 rounded-2xl border border-teal-300/30 bg-teal-400/10 p-4">
          <p className="text-sm font-medium text-teal-200">
            Event created. Customers can book it now.
          </p>
          <div className="ml-auto flex gap-2">
            <Link
              to={`/events/${createdEventId}`}
              className="rounded-lg bg-amber-400 px-4 py-2 text-xs font-bold text-navy-950 hover:bg-amber-300"
            >
              View event page
            </Link>
            <Link
              to="/events"
              className="rounded-lg border border-white/15 px-4 py-2 text-xs font-semibold text-slate-200 hover:text-teal-300"
            >
              Events list
            </Link>
          </div>
        </div>
      )}

      <div className="grid gap-5 lg:grid-cols-[minmax(360px,420px)_1fr]">
        {/* Form */}
        <form onSubmit={onSubmit} className="space-y-4 rounded-2xl border border-white/10 bg-navy-900/60 p-5" noValidate>
          <Field label="Event name" error={errors.name?.message}>
            <input {...register("name")} className="input-base" placeholder="Neon Pulse World Tour" />
          </Field>

          <div className="grid grid-cols-2 gap-3">
            <Field label="Category" error={errors.category?.message}>
              <select {...register("category")} className="input-base">
                {CATEGORIES.map((category) => (
                  <option key={category} value={category} className="bg-navy-900">
                    {category}
                  </option>
                ))}
              </select>
            </Field>
            <Field label="Date & time" error={errors.dateTime?.message}>
              <input {...register("dateTime")} type="datetime-local" className="input-base" />
            </Field>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <Field label="Ticket price (₹)" error={errors.ticketPrice?.message}>
              <input {...register("ticketPrice", { valueAsNumber: true })} type="number" min={1} className="input-base" />
            </Field>
            <Field label="Seating" error={errors.seatingMode?.message}>
              <select {...register("seatingMode")} className="input-base">
                <option value="ASSIGNED" className="bg-navy-900">Assigned (pick seats)</option>
                <option value="GENERAL_ADMISSION" className="bg-navy-900">General admission</option>
              </select>
            </Field>
          </div>

          <div className="border-t border-white/10 pt-4">
            <p className="mb-3 text-[11px] font-bold uppercase tracking-[0.18em] text-teal-300">
              Venue & capacity — drives the 3D model
            </p>
            <div className="grid grid-cols-2 gap-3">
              <Field label="Venue type" error={errors.venueType?.message}>
                <select {...register("venueType")} className="input-base">
                  <option value="STADIUM" className="bg-navy-900">Stadium</option>
                  <option value="AUDITORIUM" className="bg-navy-900">Auditorium</option>
                  <option value="THEATRE" className="bg-navy-900">Theatre</option>
                </select>
              </Field>
              <Field label="Venue name" error={errors.venueName?.message}>
                <input {...register("venueName")} className="input-base" />
              </Field>
            </div>
            <div className="mt-3 grid grid-cols-2 gap-3">
              <Field label="City" error={errors.venueCity?.message}>
                <input {...register("venueCity")} className="input-base" />
              </Field>
              <Field
                label={assigned ? "Total seats" : "Total tickets"}
                error={errors.totalSeats?.message}
              >
                <input
                  {...register("totalSeats", { valueAsNumber: true })}
                  type="number"
                  min={2}
                  className="input-base"
                  aria-describedby="seating-plan-summary"
                />
              </Field>
            </div>
            <div className="mt-3">
              <Field
                label={assigned ? "Number of sections" : "Pricing zones"}
                error={errors.sectionCount?.message}
              >
                <input
                  {...register("sectionCount", { valueAsNumber: true })}
                  type="number"
                  min={1}
                  max={40}
                  className="input-base"
                  aria-describedby="seating-plan-summary"
                />
              </Field>
            </div>
            <p id="seating-plan-summary" className="mt-3 rounded-lg border border-teal-300/20 bg-teal-400/5 px-3 py-2 text-xs leading-relaxed text-slate-300">
              <span className="font-bold text-teal-300">
                {activeTiers.length} tier{activeTiers.length === 1 ? "" : "s"}
              </span>
              {" · "}
              {tierSummary}
              <br />
              <span className="text-slate-400">
                Closest buildable layout:{" "}
                <span className="font-bold text-slate-200">
                  {plan.actualTotalSeats.toLocaleString("en-IN")} seats
                </span>{" "}
                ({matchesTarget ? "matches your target" : `nearest to ${totalSeats.toLocaleString("en-IN")}`})
                {" · "}from {formatCurrency(Number(values.ticketPrice) || 0)}
              </span>
            </p>
          </div>

          <div className="border-t border-white/10 pt-4">
            <Field label="Address" error={errors.venueAddress?.message}>
              <input {...register("venueAddress")} className="input-base" />
            </Field>
          </div>

          <button
            type="submit"
            disabled={submitting}
            data-testid="admin-create-event"
            className="w-full rounded-xl bg-amber-400 px-6 py-3 text-sm font-bold text-navy-950 shadow-soft-glow transition-all hover:bg-amber-300 disabled:opacity-60"
          >
            {submitting ? "Building venue…" : "Create event & generate 3D venue"}
          </button>
          {useMocks && (
            <p className="text-center text-[11px] text-slate-500">
              Mock mode — the event is stored in this session. Log in with an
              email starting with “admin” to reach this page.
            </p>
          )}
        </form>

        {/* Live 3D preview */}
        <div className="space-y-3">
          <div className="relative h-[420px] overflow-hidden rounded-2xl border border-white/10">
            <Suspense
              fallback={
                <div className="flex h-full items-center justify-center text-sm text-teal-300">
                  Building preview…
                </div>
              }
            >
              <VenueCanvas event={previewEvent} mode="backdrop" />
            </Suspense>
            <div className="pointer-events-none absolute left-3 top-3 rounded-lg border border-white/10 bg-navy-950/70 px-3 py-1.5 text-xs font-semibold text-teal-300 backdrop-blur-md">
              Live 3D preview · {venueType.toLowerCase()}
            </div>
          </div>
          <div className="rounded-2xl border border-white/10 bg-navy-900/60 p-4">
            <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-slate-400">
              Generated sections
            </p>
            <div className="mt-2 flex flex-wrap gap-1.5">
              {previewEvent.sections.map((section) => (
                <span
                  key={section.id}
                  className="rounded-lg border border-white/10 bg-white/5 px-2.5 py-1 text-xs font-medium text-slate-300"
                >
                  {section.name}
                </span>
              ))}
            </div>
            <p className="mt-3 text-xs text-slate-500">
              Seats are labelled the way the physical venue labels them: rows
              A, B, C… per section, seats 1…N from the aisle. A customer who
              picks <span className="font-semibold text-teal-300">B3</span> is
              buying Row B, Seat 3 — the same seat they sit in on the night.
            </p>
          </div>
        </div>
      </div>
      <AdminManagementPanel showToast={showToast} />
    </div>
  );
}

function AdminManagementPanel({ showToast }: { showToast(message: string): void }) {
  const queryClient = useQueryClient();
  const eventsQuery = useQuery({
    queryKey: ["admin-events"],
    queryFn: () => apiClient.admin.listEvents(),
  });
  const bookingsQuery = useQuery({
    queryKey: ["admin-bookings"],
    queryFn: () => apiClient.admin.getBookings(),
  });
  const refresh = () => {
    void queryClient.invalidateQueries({ queryKey: ["admin-events"] });
    void queryClient.invalidateQueries({ queryKey: ["events"] });
  };
  const updateMutation = useMutation({
    mutationFn: ({ id, input }: { id: string; input: Record<string, unknown> }) =>
      apiClient.admin.updateEvent(id, input),
    onSuccess: () => {
      refresh();
      showToast("Event details updated.");
    },
    onError: (error) => showToast(error.message || "Could not update the event."),
  });
  const deleteMutation = useMutation({
    mutationFn: (id: string) => apiClient.admin.deleteEvent(id),
    onSuccess: (result) => {
      refresh();
      showToast(result.archived
        ? "This event has bookings, so it was archived and removed from public listings."
        : "Event deleted.");
    },
    onError: (error) => showToast(error.message || "Could not delete the event."),
  });
  const addSeatsMutation = useMutation({
    mutationFn: ({ id, count }: { id: string; count: number }) =>
      apiClient.admin.addSeats(id, count),
    onSuccess: (event) => {
      refresh();
      showToast(`${event.name} now has ${event.seatsAvailable.toLocaleString("en-IN")} tickets available.`);
    },
    onError: (error) => showToast(error.message || "Could not add tickets."),
  });

  function saveEvent(event: EventSummary, formEvent: FormEvent<HTMLFormElement>) {
    formEvent.preventDefault();
    const values = new FormData(formEvent.currentTarget);
    updateMutation.mutate({
      id: event.id,
      input: {
        name: String(values.get("name") ?? "").trim(),
        category: String(values.get("category") ?? "").trim(),
        dateTime: new Date(String(values.get("dateTime"))).toISOString(),
        ticketPrice: Number(values.get("ticketPrice")),
      },
    });
  }

  function addSeats(event: EventSummary, formEvent: FormEvent<HTMLFormElement>) {
    formEvent.preventDefault();
    const values = new FormData(formEvent.currentTarget);
    const count = Number(values.get("seats"));
    if (!Number.isInteger(count) || count < 1) {
      showToast("Enter a whole number of tickets to add.");
      return;
    }
    addSeatsMutation.mutate({ id: event.id, count });
    formEvent.currentTarget.reset();
  }

  return (
    <section className="mt-10 space-y-5" aria-labelledby="admin-management-heading">
      <header>
        <h2 id="admin-management-heading" className="text-xl font-bold text-slate-100">Manage events and bookings</h2>
        <p className="mt-1 text-sm text-slate-400">Update event details, control visibility, and add general admission inventory.</p>
      </header>

      <div className="space-y-3">
        {eventsQuery.isLoading && <p className="text-sm text-slate-400">Loading events…</p>}
        {eventsQuery.isError && <p role="alert" className="text-sm text-rose-300">{eventsQuery.error.message}</p>}
        {eventsQuery.data?.map((event) => (
          <article key={event.id} className="rounded-2xl border border-white/10 bg-navy-900/60 p-4">
            <div className="mb-3 flex flex-wrap items-center gap-2">
              <h3 className="font-semibold text-slate-100">{event.eventCode} · {event.name}</h3>
              <span className="rounded-full border border-white/10 px-2 py-0.5 text-[10px] uppercase text-slate-300">
                {event.archived ? "Archived" : event.published ? "Published" : "Unpublished"}
              </span>
              <span className="text-xs text-slate-400">{event.seatingMode === "ASSIGNED" ? "Assigned seats" : "General admission"}</span>
            </div>
            <form onSubmit={(formEvent) => saveEvent(event, formEvent)} className="grid gap-2 sm:grid-cols-2 xl:grid-cols-[2fr_1fr_1fr_1fr_auto]">
              <input name="name" aria-label={`Name for ${event.name}`} required minLength={1} defaultValue={event.name} className="input-base" />
              <input name="category" aria-label={`Category for ${event.name}`} required defaultValue={event.category} className="input-base" />
              <input name="dateTime" aria-label={`Date and time for ${event.name}`} required type="datetime-local" defaultValue={toLocalDateTime(event.dateTime)} className="input-base" />
              <input name="ticketPrice" aria-label={`Ticket price for ${event.name}`} required type="number" min={0} step="0.01" defaultValue={event.ticketPrice} className="input-base" />
              <button type="submit" disabled={updateMutation.isPending} className="rounded-lg border border-teal-300/30 px-3 py-2 text-xs font-semibold text-teal-200 hover:bg-teal-300/10 disabled:opacity-50">Save</button>
            </form>
            <div className="mt-3 flex flex-wrap items-center gap-2">
              <button
                type="button"
                disabled={updateMutation.isPending || event.archived}
                onClick={() => updateMutation.mutate({ id: event.id, input: { published: !event.published } })}
                className="rounded-lg border border-white/10 px-3 py-2 text-xs font-semibold text-slate-200 hover:border-amber-300/40 disabled:opacity-50"
              >
                {event.published ? "Unpublish" : "Publish"}
              </button>
              {event.seatingMode === "GENERAL_ADMISSION" && !event.archived && (
                <form onSubmit={(formEvent) => addSeats(event, formEvent)} className="flex items-center gap-2">
                  <label className="sr-only" htmlFor={`add-seats-${event.id}`}>Number of tickets to add</label>
                  <input id={`add-seats-${event.id}`} name="seats" type="number" min={1} step={1} required placeholder="Tickets to add" className="input-base w-36" />
                  <button type="submit" disabled={addSeatsMutation.isPending} className="rounded-lg border border-teal-300/30 px-3 py-2 text-xs font-semibold text-teal-200 hover:bg-teal-300/10 disabled:opacity-50">Add tickets</button>
                </form>
              )}
              <span className="text-xs text-slate-400">{event.seatsAvailable.toLocaleString("en-IN")} available</span>
              {!event.archived && (
                <button
                  type="button"
                  disabled={deleteMutation.isPending}
                  onClick={() => {
                    if (window.confirm(`Delete “${event.name}”? Events with bookings will be archived.`)) deleteMutation.mutate(event.id);
                  }}
                  className="ml-auto rounded-lg border border-rose-300/20 px-3 py-2 text-xs font-semibold text-rose-200 hover:bg-rose-300/10 disabled:opacity-50"
                >
                  Delete / archive
                </button>
              )}
            </div>
          </article>
        ))}
        {eventsQuery.data?.length === 0 && <p className="rounded-xl border border-white/10 p-5 text-sm text-slate-400">No events are available to manage.</p>}
      </div>

      <div className="rounded-2xl border border-white/10 bg-navy-900/60 p-4">
        <h3 className="font-semibold text-slate-100">Recent bookings</h3>
        {bookingsQuery.isLoading && <p className="mt-2 text-sm text-slate-400">Loading bookings…</p>}
        {bookingsQuery.isError && <p role="alert" className="mt-2 text-sm text-rose-300">{bookingsQuery.error.message}</p>}
        <div className="mt-3 divide-y divide-white/5">
          {bookingsQuery.data?.slice(0, 10).map((booking) => (
            <div key={booking.id} className="flex flex-wrap items-center gap-x-4 gap-y-1 py-2 text-sm">
              <span className="font-mono text-teal-200">{booking.reference}</span>
              <span className="text-slate-200">{booking.event.name}</span>
              <span className="text-slate-400">{booking.status}</span>
              <span className="ml-auto text-slate-300">{formatCurrency(booking.totalPrice)}</span>
            </div>
          ))}
          {bookingsQuery.data?.length === 0 && <p className="py-2 text-sm text-slate-400">No bookings yet.</p>}
        </div>
      </div>
    </section>
  );
}

function toLocalDateTime(value: string): string {
  const date = new Date(value);
  return new Date(date.getTime() - date.getTimezoneOffset() * 60_000).toISOString().slice(0, 16);
}

function Field({
  label,
  error,
  children,
}: {
  label: string;
  error?: string;
  children: React.ReactNode;
}) {
  return (
    <label className="block">
      <span className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-slate-400">
        {label}
      </span>
      {children}
      {error && (
        <span role="alert" className="mt-1 block text-xs text-rose-300">
          {error}
        </span>
      )}
    </label>
  );
}
