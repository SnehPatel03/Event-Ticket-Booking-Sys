export function EmptyState() {
  return (
    <div className="rounded-brutal border border-dashed border-ink/25 p-12 text-center">
      <h2 className="text-xl font-bold text-ink">No events found</h2>
      <p className="mt-2 text-ink/70">
        Try changing your filters or search terms.
      </p>
    </div>
  );
}
