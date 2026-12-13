import gsap from "gsap";
import { useEffect, useRef, useState } from "react";

import { Link } from "react-router-dom";

import type { EventSummary } from "./types";

interface EventCardProps {
  event: EventSummary;
  index?: number;
}

export function EventCard({ event, index = 0 }: EventCardProps) {
  const cardRef = useRef<HTMLElement>(null);
  const [imageFailed, setImageFailed] = useState(false);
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
      className="group overflow-hidden rounded-brutal border-[3px] border-ink bg-surface shadow-brutal transition-transform duration-150 hover:-translate-y-1 hover:shadow-brutal-hover"
    >
      <Link
        to={`/events/${event.id}`}
        onClick={captureFlipState}
        aria-label={`View ${event.name}`}
      >
        <div className="aspect-video overflow-hidden bg-paper">
          {event.imageUrl && !imageFailed ? (
            <img
              data-flip-image
              src={event.imageUrl}
              alt=""
              loading="lazy"
              onError={() => setImageFailed(true)}
              className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
            />
          ) : (
            <EventArtwork id={event.id} title={event.name} category={event.category} venue={event.venue} />
          )}
        </div>
        <div className="space-y-3 p-5">
          <div className="flex items-center justify-between">
            <span className="rounded-full bg-primary/15 px-3 py-1 text-xs font-semibold uppercase tracking-wide text-ink/80">
              {event.category}
            </span>
            <span className="text-sm font-semibold text-ink/80">
              From ${event.ticketPrice}
            </span>
          </div>
          <h3 className="text-xl font-bold text-ink">{event.name}</h3>
          <p className="text-sm text-ink/75">
            {new Date(event.dateTime).toLocaleString()} · {event.venue}
          </p>
          <div>
            <div
              role="meter"
              aria-label="Seats left"
              aria-valuemin={0}
              aria-valuemax={100}
              aria-valuenow={percentage}
              className="h-1.5 overflow-hidden rounded-full bg-surface"
            >
              <div
                className={`h-full ${percentage < 20 ? "bg-primary" : "bg-primary"}`}
                style={{ width: `${percentage}%` }}
              />
            </div>
            <p
              className={`mt-2 text-xs ${
                percentage < 20 ? "text-ink/80" : "text-ink/70"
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

function EventArtwork({ id, title, category, venue }: { id: string; title: string; category: string; venue: string }) {
  const artworkId = id.replace(/[^a-zA-Z0-9_-]/g, "-");
  const backgroundId = `poster-bg-${artworkId}`;
  const glowId = `poster-glow-${artworkId}`;
  return (
    <svg
      data-flip-image
      viewBox="0 0 800 450"
      role="img"
      aria-label={`${category} event artwork for ${title}`}
      preserveAspectRatio="xMidYMid slice"
      className="h-full w-full transition-transform duration-500 group-hover:scale-105"
    >
      <defs>
        <linearGradient id={backgroundId} x1="0" y1="0" x2="1" y2="1">
          <stop stopColor="#211246" />
          <stop offset=".55" stopColor="#6337a8" />
          <stop offset="1" stopColor="#f06d5e" />
        </linearGradient>
        <radialGradient id={glowId}>
          <stop stopColor="#ffd66b" stopOpacity=".95" />
          <stop offset="1" stopColor="#ffd66b" stopOpacity="0" />
        </radialGradient>
      </defs>
      <rect width="800" height="450" fill={`url(#${backgroundId})`} />
      <circle cx="570" cy="180" r="210" fill={`url(#${glowId})`} />
      <g fill="none" stroke="#fff4d4" strokeOpacity=".32">
        <circle cx="570" cy="180" r="90" strokeWidth="2" />
        <circle cx="570" cy="180" r="130" strokeWidth="2" />
        <circle cx="570" cy="180" r="170" strokeWidth="2" />
      </g>
      <path d="M0 350 130 270l75 50 90-110 80 95 90-65 120 100 100-80 115 70v120H0Z" fill="#17102a" fillOpacity=".68" />
      <path d="M0 390 150 320l110 65 120-90 105 65 120-40 105 55 90-50v75H0Z" fill="#110d20" fillOpacity=".8" />
      <g fill="#ffe9a8" opacity=".9">
        <circle cx="105" cy="87" r="3" /><circle cx="224" cy="135" r="2" /><circle cx="354" cy="71" r="3" />
        <circle cx="695" cy="64" r="2" /><circle cx="742" cy="213" r="3" /><circle cx="448" cy="185" r="2" />
      </g>
      <text x="54" y="82" fill="#ffe9a8" fontFamily="Arial, sans-serif" fontSize="18" fontWeight="700" letterSpacing="5">VENUX LIVE · {category.toUpperCase()}</text>
      <text x="54" y="270" fill="white" fontFamily="Arial, sans-serif" fontSize="48" fontWeight="800">{title.length > 25 ? `${title.slice(0, 24)}…` : title}</text>
      <text x="57" y="307" fill="#f3eafa" fontFamily="Arial, sans-serif" fontSize="20">{venue}</text>
      <path d="M54 330h86" stroke="#ffd66b" strokeWidth="5" strokeLinecap="round" />
    </svg>
  );
}
