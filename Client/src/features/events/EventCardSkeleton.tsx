export function EventCardSkeleton() {
  return (
    <div
      data-testid="event-card-skeleton"
      className="animate-pulse overflow-hidden rounded-2xl border border-white/10 bg-navy-900 motion-reduce:animate-none"
    >
      <div className="aspect-video bg-white/10" />
      <div className="space-y-3 p-5">
        <div className="h-4 w-1/3 rounded bg-white/10" />
        <div className="h-6 w-3/4 rounded bg-white/10" />
        <div className="h-4 w-full rounded bg-white/10" />
      </div>
    </div>
  );
}
