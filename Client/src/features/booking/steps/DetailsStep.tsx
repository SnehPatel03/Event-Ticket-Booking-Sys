import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { useState } from "react";

import { MAX_TICKETS_PER_BOOKING } from "../../../lib/constants";
import { formatCurrency } from "../../../lib/format";
import type { EventSummary } from "../../events/types";
import { useBookingWizardStore } from "../../../store/useBookingWizardStore";

const detailsSchema = z.object({
  name: z.string().trim().min(2, "Please enter your full name."),
  email: z.string().email("Enter a valid email address."),
  phone: z
    .string()
    .trim()
    .regex(/^\+?[\d\s-]{8,15}$/, "Enter a valid phone number."),
  quantity: z
    .number()
    .int()
    .min(1, "Pick at least 1 ticket.")
    .max(MAX_TICKETS_PER_BOOKING, `Maximum ${MAX_TICKETS_PER_BOOKING} tickets per booking.`),
});

export type DetailsValues = z.infer<typeof detailsSchema>;

export interface DetailsStepProps {
  event: EventSummary;
  onCompleted(): void;
}

export function DetailsStep({ event, onCompleted }: DetailsStepProps) {
  const details = useBookingWizardStore((s) => s.details);
  const setDetails = useBookingWizardStore((s) => s.setDetails);
  const assigned = event.seatingMode === "ASSIGNED";
  const maxQuantity = Math.min(
    MAX_TICKETS_PER_BOOKING,
    Math.max(1, event.seatsAvailable),
  );
  const [wantsMore, setWantsMore] = useState(false);

  const {
    register,
    handleSubmit,
    setValue,
    watch,
    formState: { errors },
  } = useForm<DetailsValues>({
    resolver: zodResolver(detailsSchema),
    defaultValues: { ...details, quantity: Math.min(details.quantity, maxQuantity) },
  });

  const quantity = watch("quantity");

  const setQuantity = (next: number) => {
    // Enforce the cap in the stepper (first of three enforcement points).
    const clamped = Math.max(1, Math.min(maxQuantity, next));
    setValue("quantity", clamped, { shouldValidate: true });
    setWantsMore(next > MAX_TICKETS_PER_BOOKING);
  };

  const onSubmit = handleSubmit((values) => {
    setDetails(values);
    onCompleted();
  });

  return (
    <form onSubmit={onSubmit} className="mx-auto max-w-xl space-y-6" noValidate>
      <div className="rounded-2xl border border-white/10 bg-navy-900/60 p-6">
        <h2 className="text-lg font-bold text-slate-100">Your details</h2>
        <p className="mt-1 text-sm text-slate-400">
          {event.name} · {event.venueDetails.name}, {event.venueDetails.city}
        </p>

        <div className="mt-5 grid gap-4">
          <Field label="Full name" error={errors.name?.message}>
            <input
              {...register("name")}
              autoComplete="name"
              placeholder="Aarav Sharma"
              className="input-base"
            />
          </Field>
          <Field label="Email" error={errors.email?.message}>
            <input
              {...register("email")}
              type="email"
              autoComplete="email"
              placeholder="aarav@example.com"
              className="input-base"
            />
          </Field>
          <Field label="Phone" error={errors.phone?.message}>
            <input
              {...register("phone")}
              type="tel"
              autoComplete="tel"
              placeholder="+91 98200 00000"
              className="input-base"
            />
          </Field>

          <Field
            label={assigned ? "Seats to pick" : "Number of tickets"}
            error={errors.quantity?.message}
          >
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => setQuantity(quantity - 1)}
                disabled={quantity <= 1}
                className="h-10 w-10 rounded-lg border border-white/15 bg-white/5 text-lg font-bold text-slate-200 transition-colors hover:border-teal-300/50 hover:text-teal-300 disabled:opacity-40"
                aria-label="Decrease quantity"
              >
                −
              </button>
              <span className="w-10 text-center text-lg font-bold text-slate-100" data-testid="quantity-value">
                {quantity}
              </span>
              <button
                type="button"
                onClick={() => setQuantity(quantity + 1)}
                disabled={quantity >= maxQuantity}
                className="h-10 w-10 rounded-lg border border-white/15 bg-white/5 text-lg font-bold text-slate-200 transition-colors hover:border-teal-300/50 hover:text-teal-300 disabled:opacity-40"
                aria-label="Increase quantity"
              >
                +
              </button>
              <p className="text-xs text-slate-400">
                Maximum {MAX_TICKETS_PER_BOOKING} tickets per booking.
                {wantsMore && (
                  <span className="mt-1 block text-teal-300">
                    Need more? You can make another booking right after this one.
                  </span>
                )}
              </p>
            </div>
          </Field>
        </div>
      </div>

      <div className="flex items-center justify-between rounded-2xl border border-teal-300/20 bg-teal-400/5 p-4">
        <div>
          <p className="text-xs uppercase tracking-widest text-teal-300">Starting from</p>
          <p className="text-xl font-bold text-slate-100">
            {formatCurrency(Math.min(...event.sections.map((s) => s.priceFrom), event.ticketPrice))}
            <span className="ml-1 text-sm font-medium text-slate-400">/ ticket</span>
          </p>
        </div>
        <button
          type="submit"
          className="rounded-xl bg-amber-400 px-6 py-3 text-sm font-bold text-navy-950 shadow-soft-glow transition-all hover:bg-amber-300 active:scale-[0.98]"
        >
          {assigned ? "Choose seats in 3D" : "Continue"}
        </button>
      </div>
    </form>
  );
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
