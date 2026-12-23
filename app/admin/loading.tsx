/** Same shape as the lists it stands in for, so nothing jumps when they arrive. */
export default function Loading() {
  return (
    <div role="status" className="animate-pulse">
      <span className="sr-only">جارٍ التحميل</span>
      <div className="h-9 w-44 rounded-xl bg-ink-200" />
      <div className="mt-3 h-5 w-72 max-w-full rounded-lg bg-ink-200/70" />
      <div className="mt-8 divide-y divide-border rounded-2xl border border-border bg-white">
        {[52, 40, 60, 44, 56, 48].map((w) => (
          <div key={w} className="flex items-center gap-3 px-5 py-4">
            <div className="size-11 shrink-0 rounded-full bg-ink-100" />
            <div className="flex-1 space-y-2.5">
              <div className="h-4 rounded bg-ink-100" style={{ width: `${w}%` }} />
              <div className="h-3 w-1/4 rounded bg-ink-100" />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
