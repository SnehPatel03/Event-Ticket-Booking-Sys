interface PaginationProps {
  page: number;
  totalPages: number;
  onPageChange(page: number): void;
}

export function Pagination({
  page,
  totalPages,
  onPageChange,
}: PaginationProps) {
  if (totalPages <= 1) {
    return null;
  }
  return (
    <nav className="flex items-center justify-center gap-3" aria-label="Pagination">
      <button
        type="button"
        disabled={page <= 1}
        onClick={() => onPageChange(page - 1)}
        className="rounded-brutal border-[3px] border-ink bg-surface px-4 py-2 font-bold text-ink shadow-brutal active:translate-x-1 active:translate-y-1 active:shadow-none disabled:opacity-40"
      >
        Previous
      </button>
      <span className="text-sm text-ink/75">
        Page {page} of {totalPages}
      </span>
      <button
        type="button"
        disabled={page >= totalPages}
        onClick={() => onPageChange(page + 1)}
        className="rounded-brutal border-[3px] border-ink bg-surface px-4 py-2 font-bold text-ink shadow-brutal active:translate-x-1 active:translate-y-1 active:shadow-none disabled:opacity-40"
      >
        Next
      </button>
    </nav>
  );
}
