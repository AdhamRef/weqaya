import { num } from "@/components/app-ui/kit";
import { ShieldFace, type Mood } from "@/components/dashboard/shield-face";
import type { CountWindows, Safety } from "@/components/dashboard/safety";
import { cn } from "@/lib/utils";

export const MOOD: Record<Safety, Mood> = {
  working: "wink",
  quiet: "worried",
  waiting: "happy",
  setup: "sleep",
  unknown: "sleep",
  untracked: "happy",
};

const WINDOWS: { key: keyof CountWindows; label: string }[] = [
  { key: "day", label: "آخر ٢٤ ساعة" },
  { key: "week", label: "آخر ٧ أيام" },
  { key: "month", label: "آخر ٣٠ يومًا" },
  { key: "all", label: "آخر سنة" },
];

/** The one hero of a page: the state in words, the next step, and what was stopped. */
export function SafetyHero({
  mood,
  eyebrow,
  title,
  children,
  action,
  counts,
  today,
}: {
  mood: Mood;
  eyebrow?: React.ReactNode;
  title: React.ReactNode;
  children?: React.ReactNode;
  action?: React.ReactNode;
  /** Leave out where nothing could have been stopped yet. */
  counts?: CountWindows;
  /** Only the last 24 hours, in one line. null: it couldn't be read. */
  today?: number | null;
}) {
  return (
    <section className="relative isolate overflow-hidden rounded-3xl bg-linear-to-bl from-brand-900 via-brand-800 to-teal-800 text-white shadow-card">
      <div aria-hidden className="bg-stars absolute inset-0 -z-10" />
      <div className="flex items-start gap-4 p-5 sm:items-center sm:gap-7 sm:p-8">
        <ShieldFace mood={mood} className="h-auto w-16 shrink-0 sm:w-28" />
        <div className="min-w-0 flex-1">
          {eyebrow && <p className="mb-1 text-sm font-bold text-mint-200">{eyebrow}</p>}
          <h2 className="text-balance text-2xl font-extrabold leading-snug sm:text-3xl">{title}</h2>
          {children && <div className="mt-1.5 max-w-xl leading-7 text-brand-100">{children}</div>}
          {action && <div className="mt-4 hidden flex-wrap gap-2.5 sm:flex">{action}</div>}
        </div>
      </div>
      {action && <div className="grid gap-2.5 px-5 pb-5 sm:hidden">{action}</div>}
      {counts && <Counts counts={counts} />}
      {today !== undefined && <Today n={today} />}
    </section>
  );
}

function Today({ n }: { n: number | null }) {
  return (
    <div className="flex items-center gap-4 border-t border-white/15 px-5 py-3.5 text-sm leading-6 text-brand-100 sm:px-8">
      {n === null ? (
        "تعذّر تحميل عدد الطلبات التي أوقفناها. حدّث الصفحة بعد قليل."
      ) : n === 0 ? (
        "لم نوقف أي طلب في آخر ٢٤ ساعة."
      ) : (
        <>
          <span className="text-3xl font-extrabold leading-none text-white">{num(n)}</span>
          <span>
            <span className="block font-bold text-white">{requestWord(n)} في آخر ٢٤ ساعة</span>
            كثير منها ترسله التطبيقات من نفسها
          </span>
        </>
      )}
    </div>
  );
}

/** Beside the figure itself: «طلبات أوقفناها». */
const requestWord = (n: number) => (n === 1 ? "طلب أوقفناه" : n % 100 >= 3 && n % 100 <= 10 ? "طلبات أوقفناها" : n % 100 >= 11 ? "طلبًا أوقفناه" : "طلب أوقفناه");

function Counts({ counts }: { counts: CountWindows }) {
  if (WINDOWS.every((w) => counts[w.key] === null)) {
    return <p className="border-t border-white/15! px-5 py-4 text-sm text-brand-100 sm:px-8">تعذّر تحميل أعداد الحجب الآن. حدّث الصفحة بعد قليل.</p>;
  }
  return (
    <div className="border-t border-white/15! px-5 py-4 sm:px-8 sm:py-5">
      <p className="text-sm font-bold text-brand-100">طلبات أوقفناها</p>
      <dl className="mt-3 grid grid-cols-2 gap-x-4 gap-y-4 sm:grid-cols-4">
        {WINDOWS.map((w, i) => {
          const n = counts[w.key];
          return (
            <div key={w.key} className={cn("flex flex-col-reverse justify-end", i > 0 && "sm:border-s sm:border-white/15! sm:ps-5")}>
              <dt className="mt-1.5 text-sm text-brand-100">{w.label}</dt>
              <dd className="text-2xl font-extrabold leading-none sm:text-3xl">
                {n === null ? (
                  <span className="text-base font-bold text-brand-200">غير متاح الآن</span>
                ) : n === 0 ? (
                  // On its own, «٠» looks like a stray dot.
                  <span className="text-xl sm:text-2xl">لا شيء</span>
                ) : (
                  num(n)
                )}
              </dd>
            </div>
          );
        })}
      </dl>
    </div>
  );
}

/** The hero's button: white on navy. */
export const heroBtn =
  "inline-flex min-h-12 items-center justify-center gap-2 rounded-xl bg-white px-6 font-bold text-brand-800 transition-colors hover:bg-mint-50 sm:min-h-11";
