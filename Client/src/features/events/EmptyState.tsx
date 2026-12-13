export function EmptyState() {
  return (
    <div className="rounded-2xl border border-dashed border-white/15 p-12 text-center">
      <h2 className="text-xl font-bold text-white">No events found</h2>
      <p className="mt-2 text-slate-400">
        Try changing your filters or search terms.
      </p>
    </div>
  );
}
