export default function DashboardLoading() {
  return (
    <div className="w-full space-y-4 animate-pulse">
      {/* Compact Header Shimmer */}
      <div className="flex items-center justify-between">
        <div className="space-y-1.5">
          <div className="h-5 w-44 rounded-md bg-slate-200/80 dark:bg-slate-800" />
          <div className="h-3 w-72 rounded bg-slate-200/60 dark:bg-slate-800/70" />
        </div>
        <div className="flex items-center gap-2">
          <div className="h-8 w-24 rounded-lg bg-slate-200/70 dark:bg-slate-800" />
          <div className="h-8 w-28 rounded-lg bg-slate-200/80 dark:bg-slate-800" />
        </div>
      </div>

      {/* Horizontal Metric Strip Shimmer */}
      <div className="grid grid-cols-2 lg:grid-cols-4 divide-x divide-border rounded-xl border border-border bg-card">
        {[1, 2, 3, 4].map((i) => (
          <div key={i} className="px-4 py-3 space-y-2">
            <div className="h-3 w-20 rounded bg-slate-200/70 dark:bg-slate-800" />
            <div className="h-5 w-24 rounded bg-slate-200/90 dark:bg-slate-800" />
          </div>
        ))}
      </div>

      {/* Content Rows Shimmer */}
      <div className="rounded-xl border border-border bg-card p-3 space-y-2.5">
        <div className="h-8 w-full rounded-lg bg-slate-100 dark:bg-slate-800/60" />
        {[1, 2, 3, 4, 5].map((i) => (
          <div
            key={i}
            className="h-11 w-full rounded-lg border border-border/60 bg-slate-50/60 dark:bg-slate-800/40"
          />
        ))}
      </div>
    </div>
  );
}
