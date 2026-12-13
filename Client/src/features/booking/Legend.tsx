export function Legend() {
  return (
    <div className="flex flex-wrap items-center gap-x-5 gap-y-2 text-xs text-slate-300">
      <span>
        <i className="mr-2 inline-block h-3 w-3 rounded-sm bg-teal-400" />
        Available
      </span>
      <span>
        <i className="mr-2 inline-block h-3 w-3 rounded-sm bg-amber-400" />
        Selected
      </span>
      <span>
        <i className="mr-2 inline-block h-3 w-3 rounded-sm bg-slate-500" />
        Held
      </span>
      <span>
        <i className="mr-2 inline-block h-3 w-3 rounded-sm bg-slate-700" />
        Sold
      </span>
    </div>
  );
}
