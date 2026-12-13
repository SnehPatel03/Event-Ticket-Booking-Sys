export function EventCardSkeleton() {
  return (
    <div
      data-testid="event-card-skeleton"
      className="animate-pulse overflow-hidden rounded-brutal border border-ink/25 bg-surface"
    >
      <div className="aspect-video bg-surface" />
      <div className="space-y-3 p-5">
        <div className="h-4 w-1/3 rounded bg-surface" />
        <div className="h-6 w-3/4 rounded bg-surface" />
        <div className="h-4 w-full rounded bg-surface" />
      </div>
    </div>
  );
}
