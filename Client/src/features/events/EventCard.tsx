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
  const percentage = Math.min(100, event.seatsAvailable);

  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      return;
    }
    gsap.fromTo(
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
          <img
            data-flip-image
            src={`/events/${event.id}.jpg`}
            alt=""
            loading="lazy"
            className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
          />
        </div>
        <div className="space-y-3 p-5">
          <div className="flex items-center justify-between">
            <span className="rounded-full bg-teal-400/15 px-3 py-1 text-xs font-semibold uppercase tracking-wide text-teal-300">
              {event.category}
            </span>
            <span className="text-sm font-semibold text-amber-300">
              From ${event.ticketPrice}
            </span>
          </div>
          <h3 className="text-xl font-bold text-white">{event.name}</h3>
          <p className="text-sm text-slate-300">
            {new Date(event.dateTime).toLocaleString()} · {event.venue}
          </p>
          <div>
            <div
              role="meter"
              aria-label="Seats left"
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
            <p
              className={`mt-2 text-xs ${
                percentage < 20 ? "text-amber-300" : "text-slate-400"
              }`}
            >
              {event.seatsAvailable === 0
                ? "Sold out"
                : `${event.seatsAvailable} seat${event.seatsAvailable === 1 ? "" : "s"} left`}
            </p>
          </div>
        </div>
      </Link>
    </article>
  );
}
