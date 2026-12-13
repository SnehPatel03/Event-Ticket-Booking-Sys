import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Plus } from 'lucide-react';

/**
 * VenuX landing page: one screen, no scrolling.
 *
 * - "See events" is the primary action for everyone.
 * - "Create event" is shown to admins only. Everyone else gets a quiet
 *   "Admin sign in" link that returns them to /admin after login.
 * - The ticket on the right is a small interactive seat demo. It is purely
 *   decorative and never talks to the API.
 *
 * Props
 * - isAdmin:    true when the logged-in user has the ADMIN role.
 * - maxTickets: pass MAX_TICKETS_PER_BOOKING from lib/constants so the demo
 *               follows the same limit as the real booking flow. Nothing is
 *               hardcoded here.
 *
 * Layout note: the root height is 100dvh minus --nav-h. If this page renders
 * under your app navbar, set --nav-h (for example 72px) on the shell so the
 * page still fits without scrolling. It defaults to 0px.
 */

type LandingPageProps = {
  isAdmin?: boolean;
  maxTickets?: number;
};

const ROWS = ['A', 'B', 'C', 'D', 'E', 'F'] as const;
const SEATS_PER_ROW = 10;
const AISLE_AFTER = 5; // visual gap between seat 5 and seat 6

// A fixed set of "taken" seats so the demo looks the same on every load.
const TAKEN = new Set([
  'A3', 'A4', 'B2', 'B7', 'C2', 'C3', 'D8', 'D9', 'E5', 'F1', 'F10',
]);

const seatCode = (row: string, seat: number) => `${row}${seat}`;

const baseButton =
  'inline-flex items-center justify-center gap-2 border-[3px] border-[#111] px-6 py-3 ' +
  'text-base font-bold text-[#111] transition-[transform,box-shadow] duration-100 ' +
  'shadow-[5px_5px_0_#111] hover:-translate-x-0.5 hover:-translate-y-0.5 hover:shadow-[7px_7px_0_#111] ' +
  'active:translate-x-[5px] active:translate-y-[5px] active:shadow-none ' +
  'motion-reduce:transition-none motion-reduce:hover:translate-x-0 motion-reduce:hover:translate-y-0 ' +
  'focus-visible:outline focus-visible:outline-[3px] focus-visible:outline-offset-4 focus-visible:outline-[#111]';

export default function LandingPage({ isAdmin = false, maxTickets }: LandingPageProps) {
  const [picked, setPicked] = useState<string[]>([]);
  const [limitHit, setLimitHit] = useState(false);

  // Keep the page from scrolling while this screen is mounted.
  useEffect(() => {
    const previous = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = previous;
    };
  }, []);

  const toggleSeat = (code: string) => {
    setLimitHit(false);
    setPicked((current) => {
      if (current.includes(code)) return current.filter((c) => c !== code);
      if (maxTickets !== undefined && current.length >= maxTickets) {
        setLimitHit(true);
        return current;
      }
      return [...current, code];
    });
  };

  const summary = useMemo(() => {
    if (picked.length === 0) return 'Tap a free seat to try it';
    const extra = picked.length > 3 ? ` and ${picked.length - 3} more` : '';
    return `${picked.slice(0, 3).join(', ')}${extra}`;
  }, [picked]);

  return (
    <main
      className="relative flex h-[calc(100dvh-var(--nav-h,0px))] w-full flex-col overflow-hidden bg-[#F4EFE6] text-[#111]"
      style={{ fontFamily: "'Space Grotesk', system-ui, sans-serif" }}
    >
      <div className="mx-auto grid min-h-0 w-full max-w-6xl flex-1 items-center gap-10 px-6 py-6 md:grid-cols-[1.1fr_0.9fr] md:px-10">
        {/* Left: message and actions */}
        <section className="flex flex-col gap-6">
          <h1 className="text-[clamp(2.6rem,7.2vw,5.75rem)] font-bold leading-[0.95] tracking-tight">
            Pick your seat in 3D.
          </h1>

          <p className="max-w-[34ch] text-[clamp(1.05rem,1.8vw,1.35rem)] font-medium leading-snug text-[#111]/80">
            Walk through the venue, choose the exact seat you want, and get your ticket in seconds.
          </p>

          <div className="flex flex-wrap items-center gap-4 pt-2">
            <Link to="/events" className={`${baseButton} bg-[#FFD23F]`}>
              See events
              <ArrowRight size={20} strokeWidth={3} aria-hidden="true" />
            </Link>

            {isAdmin && (
              <Link to="/admin/events" className={`${baseButton} bg-white`}>
                <Plus size={20} strokeWidth={3} aria-hidden="true" />
                Create event
              </Link>
            )}
          </div>

          {!isAdmin && (
            <Link
              to="/login?redirect=/admin"
              className="w-fit text-sm font-semibold underline decoration-[3px] underline-offset-4 hover:bg-[#FFD23F] focus-visible:outline focus-visible:outline-[3px] focus-visible:outline-offset-4 focus-visible:outline-[#111]"
            >
              Admin sign in
            </Link>
          )}
        </section>

        {/* Right: interactive demo ticket (hidden on small or short screens) */}
        <section
          aria-label="Seat picking demo"
          className="hidden justify-self-center md:block [@media(max-height:620px)]:hidden"
        >
          <div className="relative w-[min(30rem,40vw)] rotate-2 border-[3px] border-[#111] bg-white shadow-[10px_10px_0_#111] motion-reduce:rotate-0">
            {/* Ticket notches */}
            <span aria-hidden="true" className="absolute -left-[14px] top-[58%] h-6 w-6 rounded-full border-[3px] border-[#111] bg-[#F4EFE6]" />
            <span aria-hidden="true" className="absolute -right-[14px] top-[58%] h-6 w-6 rounded-full border-[3px] border-[#111] bg-[#F4EFE6]" />

            {/* Stage bar */}
            <div className="border-b-[3px] border-[#111] bg-[#111] py-2 text-center text-sm font-bold text-[#F4EFE6]">
              Stage
            </div>

            {/* Seat grid */}
            <div className="flex flex-col gap-1.5 p-5">
              {ROWS.map((row) => (
                <div key={row} className="flex items-center gap-1.5">
                  <span
                    className="w-4 text-xs font-bold text-[#111]/60"
                    style={{ fontFamily: "'Space Mono', ui-monospace, monospace" }}
                    aria-hidden="true"
                  >
                    {row}
                  </span>
                  <div className="flex flex-1 items-center gap-1.5">
                    {Array.from({ length: SEATS_PER_ROW }, (_, i) => {
                      const seat = i + 1;
                      const code = seatCode(row, seat);
                      const taken = TAKEN.has(code);
                      const selected = picked.includes(code);
                      return (
                        <span key={code} className="contents">
                          <button
                            type="button"
                            disabled={taken}
                            aria-pressed={selected}
                            aria-label={`Row ${row} seat ${seat}, ${taken ? 'taken' : selected ? 'yours' : 'free'}`}
                            onClick={() => toggleSeat(code)}
                            className={[
                              'aspect-square flex-1 border-2 border-[#111] transition-transform duration-100',
                              'focus-visible:outline focus-visible:outline-[3px] focus-visible:outline-offset-2 focus-visible:outline-[#111]',
                              taken
                                ? 'cursor-not-allowed bg-[#111]'
                                : selected
                                  ? 'bg-[#FFD23F] -translate-y-0.5 shadow-[2px_2px_0_#111]'
                                  : 'bg-[#3DDC97] hover:-translate-y-0.5 hover:shadow-[2px_2px_0_#111] motion-reduce:hover:translate-y-0',
                            ].join(' ')}
                          />
                          {seat === AISLE_AFTER && <span aria-hidden="true" className="w-3 shrink-0" />}
                        </span>
                      );
                    })}
                  </div>
                </div>
              ))}
            </div>

            {/* Perforation */}
            <div aria-hidden="true" className="border-t-[3px] border-dashed border-[#111]" />

            {/* Footer: legend and result */}
            <div className="flex items-center justify-between gap-4 px-5 py-4">
              <ul className="flex items-center gap-3 text-xs font-semibold">
                <li className="flex items-center gap-1.5">
                  <span className="h-3.5 w-3.5 border-2 border-[#111] bg-[#3DDC97]" /> Free
                </li>
                <li className="flex items-center gap-1.5">
                  <span className="h-3.5 w-3.5 border-2 border-[#111] bg-[#FFD23F]" /> Yours
                </li>
                <li className="flex items-center gap-1.5">
                  <span className="h-3.5 w-3.5 border-2 border-[#111] bg-[#111]" /> Taken
                </li>
              </ul>
              <p
                aria-live="polite"
                className="text-right text-sm font-bold"
                style={{ fontFamily: "'Space Mono', ui-monospace, monospace" }}
              >
                {limitHit && maxTickets !== undefined
                  ? `Limit is ${maxTickets} seats`
                  : summary}
              </p>
            </div>
          </div>
        </section>
      </div>

      <p className="shrink-0 border-t-[3px] border-[#111] px-6 py-3 text-center text-sm font-semibold md:px-10">
        Seats are held for you while you check out.
      </p>
    </main>
  );
}