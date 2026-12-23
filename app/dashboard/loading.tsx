/** The shape of a page while its figures load. The menu stays in place. */
export default function Loading() {
  return (
    <div role="status" className="animate-pulse space-y-5 sm:space-y-6">
      <span className="sr-only">جارٍ التحميل</span>
      <div className="h-9 w-44 rounded-xl bg-ink-200" />
      <div className="h-64 rounded-3xl bg-brand-800/80" />
      <div className="space-y-px overflow-hidden rounded-2xl border border-border bg-white">
        {[0, 1, 2].map((i) => (
          <div key={i} className="flex items-center gap-4 p-5">
            <div className="size-11 rounded-full bg-ink-100" />
            <div className="flex-1 space-y-2.5">
              <div className="h-4 w-1/3 rounded bg-ink-200" />
              <div className="h-3.5 w-2/3 rounded bg-ink-100" />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
