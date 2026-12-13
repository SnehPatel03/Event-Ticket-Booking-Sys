export function Breadcrumb({
  venue,
  section,
  row,
  seat,
}: {
  venue: string;
  section?: string | null;
  row?: string | null;
  seat?: string | null;
}) {
  return (
    <p className="text-xs text-slate-500">
      {venue}
      {section ? ` › ${section}` : ""}
      {row && seat ? ` › Row ${row} · Seat ${seat}` : ""}
    </p>
  );
}
