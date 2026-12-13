import gsap from "gsap";
import { useEffect, useRef } from "react";

import { Link } from "react-router-dom";

import type { EventSummary } from "./types";

interface EventCardProps {
  event: EventSummary;
  index?: number;
}

export function EventCard({ event, index = 0 }: EventCardProps) {
  const cardRef = useRef<HTMLElement>(null);
  const percentage =
    event.totalSeats && event.totalSeats > 0
      ? Math.max(0, Math.min(100, (event.seatsAvailable / event.totalSeats) * 100))
      : undefined;
  const hasStarted = new Date(event.dateTime).getTime() <= Date.now();
  const price = new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(event.ticketPrice);

  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      return;
    }
    const tween = gsap.fromTo(
      cardRef.current,
      { opacity: 0, y: 24 },
      {
        opacity: 1,
        y: 0,
        duration: 0.45,
        delay: index * 0.08,
        ease: "power2.out",
      },
    );
    return () => {
      tween.kill();
    };
  }, [index]);

  function captureFlipState() {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      return;
    }
    const image = cardRef.current?.querySelector("[data-flip-image]");
    if (image) {
      sessionStorage.setItem(
        "venux-flip-state",
        JSON.stringify({
          rect: image.getBoundingClientRect(),
          src: image.getAttribute("src"),
        }),
      );
    }
  }

  return (
    <article
      ref={cardRef}
      className="group overflow-hidden rounded-2xl border border-white/10 bg-navy-900 shadow-soft-glow transition-transform duration-300 hover:-translate-y-1"
    >
      <Link
        to={`/events/${event.id}`}
        onClick={captureFlipState}
        aria-label={`View ${event.name}`}
      >
        <div className="aspect-video overflow-hidden bg-navy-950">
          {event.imageUrl ? (
            <img
              data-flip-image
              src={event.imageUrl}
              alt={`${event.name} event poster`}
              loading="lazy"
              className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
            />
          ) : (
            <div
              aria-hidden="true"
              className="flex h-full items-end bg-[radial-gradient(ellipse_at_75%_20%,rgb(45_212_191_/_0.4),transparent_40%),linear-gradient(135deg,#10273a,#07111f_70%)] p-5 transition-transform duration-500 group-hover:scale-105"
            >
              <span className="text-xs font-semibold uppercase tracking-[0.25em] text-teal-200/80">
                {event.venue}
              </span>
            </div>
          )}
        </div>
        <div className="space-y-3 p-5">
          <div className="flex items-center justify-between">
            <div className="flex gap-2">
              <span className="rounded-full bg-teal-400/15 px-3 py-1 text-xs font-semibold uppercase tracking-wide text-teal-300">
                {event.category}
              </span>
              {hasStarted && (
                <span className="rounded-full bg-white/10 px-3 py-1 text-xs font-semibold text-slate-300">
                  Started
                </span>
              )}
            </div>
            <span className="text-sm font-semibold text-amber-300">
              From {price}
            </span>
          </div>
          <h3 className="text-xl font-bold text-white">{event.name}</h3>
          <p className="text-sm text-slate-300">
            {new Date(event.dateTime).toLocaleString()} · {event.venue}
          </p>
          <div>
            {percentage !== undefined && (
              <div
                role="meter"
                aria-label="Seats remaining"
                aria-valuemin={0}
                aria-valuemax={100}
                aria-valuenow={percentage}
                className="h-1.5 overflow-hidden rounded-full bg-white/10"
              >
                <div
                  className={`h-full ${percentage < 20 ? "bg-amber-400" : "bg-teal-400"}`}
                  style={{ width: `${percentage}%` }}
                />
              </div>
            )}
            <p className={`mt-2 text-xs ${percentage !== undefined && percentage < 20 ? "text-amber-300" : "text-slate-400"}`}>
              {hasStarted
                ? "Started"
                : event.seatsAvailable === 0
                  ? "Sold out"
                  : `${event.seatsAvailable} seat${event.seatsAvailable === 1 ? "" : "s"} left`}
            </p>
          </div>
        </div>
      </Link>
    </article>
  );
}
