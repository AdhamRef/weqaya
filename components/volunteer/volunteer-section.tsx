import Link from "next/link";
import { ArrowLeft, HandHeart } from "lucide-react";
import { btn } from "@/components/app-ui/kit";
import { WAY_ICONS } from "@/components/volunteer/way-icons";
import { WAYS } from "@/lib/volunteer-ways";
import { cn } from "@/lib/utils";

/**
 * The invitation to volunteer, above the invitation to share. The ways to help are
 * the buttons: choosing one is already the first step.
 */
export function VolunteerSection({ className }: { className?: string }) {
  return (
    <section
      aria-labelledby="volunteer-title"
      className={cn("overflow-hidden rounded-4xl border border-mint-200 bg-mint-50 p-5 text-start sm:p-9 lg:p-11", className)}
    >
      <div className="grid items-center gap-8 lg:grid-cols-[1fr_1.1fr] lg:gap-12">
        <div>
          <p className="inline-flex items-center gap-2 text-sm font-extrabold text-mint-800">
            <HandHeart className="size-5" />
            تطوّع معنا
          </p>
          <h2 id="volunteer-title" className="mt-3 text-balance text-[1.75rem] font-extrabold leading-tight text-brand-800 sm:text-4xl sm:leading-tight">
            بيوت كثيرة تنتظر من يعينها
          </h2>
          <p className="mt-3 text-pretty leading-8 text-ink-700 sm:text-lg">
            وقاية مجانية للجميع، وتكبر بأيدي من يساعد فيها. ساعة من وقتك، أو شيء تتقنه، قد يعين أبًا على حماية أولاده.
          </p>
          <blockquote className="mt-6 border-s-4 border-amber-400 ps-4">
            <p className="text-pretty text-lg font-extrabold leading-9 text-brand-800 sm:text-xl sm:leading-10">
              «وَاللَّهُ فِي عَوْنِ الْعَبْدِ مَا كَانَ الْعَبْدُ فِي عَوْنِ أَخِيهِ»
            </p>
            <footer className="mt-1 text-sm font-bold text-ink-600">رواه مسلم</footer>
          </blockquote>
        </div>

        <div>
          <h3 className="text-lg font-extrabold text-brand-800">كيف تحب أن تساعد؟</h3>
          <ul className="mt-3.5 grid grid-cols-2 gap-2.5 sm:gap-3">
            {WAYS.map((w) => {
              const Icon = WAY_ICONS[w.value];
              return (
                <li key={w.value} className="flex">
                  <Link
                    href={`/volunteer?way=${w.value}`}
                    className="group flex w-full flex-col gap-3 rounded-2xl bg-white p-3.5 shadow-soft ring-1 ring-mint-200 transition-[box-shadow,transform] duration-200 hover:shadow-card hover:ring-teal-500 active:scale-[.98] sm:flex-row sm:items-center sm:p-4"
                  >
                    <span className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-mint-100 text-mint-800 transition-colors group-hover:bg-teal-600 group-hover:text-white">
                      <Icon className="size-5.5" strokeWidth={1.75} />
                    </span>
                    <span className="min-w-0">
                      <span className="block font-extrabold leading-6 text-brand-800">{w.label}</span>
                      <span className="mt-0.5 block text-sm leading-5 text-ink-600">{w.hint}</span>
                    </span>
                  </Link>
                </li>
              );
            })}
          </ul>
          <p className="mt-4 text-sm leading-6 text-ink-700">تختار ما يناسب وقتك، وتتوقف متى شئت.</p>
        </div>
      </div>
    </section>
  );
}

/** The same invitation in one line, for the signed-in home. */
export function VolunteerStrip() {
  return (
    <section className="flex flex-col gap-4 rounded-2xl border border-mint-200 bg-mint-50 p-5 sm:flex-row sm:items-center sm:gap-5 sm:p-6">
      <span className="flex size-13 shrink-0 items-center justify-center rounded-2xl bg-white text-mint-800">
        <HandHeart className="size-6.5" strokeWidth={1.75} />
      </span>
      <div className="min-w-0 flex-1">
        <h2 className="text-lg font-extrabold text-brand-800">بيوت كثيرة تنتظر من يعينها</h2>
        <p className="mt-0.5 leading-7 text-ink-700">«وَاللَّهُ فِي عَوْنِ الْعَبْدِ مَا كَانَ الْعَبْدُ فِي عَوْنِ أَخِيهِ» رواه مسلم</p>
      </div>
      <Link href="/volunteer" className={btn("outline", "shrink-0")}>
        تطوّع معنا
        <ArrowLeft className="size-4.5" />
      </Link>
    </section>
  );
}
