import Link from "next/link";
import { ArrowLeft, HandHeart } from "lucide-react";
import { btn } from "@/components/app-ui/kit";
import { NightStreet } from "@/components/volunteer/night-street";
import { WAY_ICONS } from "@/components/volunteer/way-icons";
import { WAYS } from "@/lib/volunteer-ways";
import { cn } from "@/lib/utils";

/**
 * The invitation to volunteer, under the invitation to share: a street at night with one
 * window lit. The ways to help are the buttons, and pointing at one lights another window.
 */
export function VolunteerSection({ className }: { className?: string }) {
  return (
    <section
      aria-labelledby="volunteer-title"
      className={cn("group overflow-hidden rounded-4xl bg-white text-start shadow-lift", className)}
    >
      <div className="bg-linear-to-b from-brand-950 to-brand-700">
        <div className="px-5 pt-8 sm:px-10 sm:pt-12 lg:px-12">
          <h2 id="volunteer-title" className="max-w-xl text-balance text-[2rem] font-extrabold leading-tight text-white sm:text-5xl sm:leading-tight">
            الليلة، هناك من يقاوم <span className="text-mint-300">وحده</span>
          </h2>
          <p className="mt-4 max-w-xl text-pretty leading-8 text-brand-100 sm:text-lg sm:leading-9">
            شاب يريد أن يبدأ من جديد ولا يعرف كيف. وأم تدعو لابنها في كل سجدة، ولا تعرف كيف تحميه.
            <strong className="mt-1 block font-extrabold text-mint-300">ساعة منك قد تكون جواب دعائهما.</strong>
          </p>
        </div>
        <NightStreet className="mt-6 h-36 sm:h-48" />
      </div>

      <div className="grid gap-8 p-5 pb-7 sm:p-10 lg:grid-cols-[1fr_1.35fr] lg:gap-12 lg:p-12">
        <figure className="self-center">
          <blockquote className="text-balance font-quran text-[1.75rem] font-bold leading-[2] text-brand-800 sm:text-[2.125rem] sm:leading-[2]">
            ﴿ وَمَنْ أَحْيَاهَا فَكَأَنَّمَا أَحْيَا النَّاسَ جَمِيعًا ﴾
          </blockquote>
          <figcaption className="mt-2 text-sm font-bold text-teal-600">سورة المائدة، الآية ٣٢</figcaption>
        </figure>

        <div>
          <h3 className="text-lg font-extrabold text-brand-800">مد يدك بما تستطيع</h3>
          <ul className="mt-3.5 grid gap-2.5 sm:grid-cols-2 sm:gap-3">
            {WAYS.map((w) => {
              const Icon = WAY_ICONS[w.value];
              return (
                <li key={w.value} className="flex">
                  <Link
                    href={`/volunteer?way=${w.value}`}
                    data-way={w.value}
                    className="flex w-full items-center gap-3.5 rounded-2xl bg-mint-50 p-3.5 ring-1 ring-mint-100 transition-[box-shadow,transform] duration-200 hover:shadow-card hover:ring-2 hover:ring-mint-300 active:scale-[.98]"
                  >
                    <span className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-white text-teal-700">
                      <Icon className="size-5.5" strokeWidth={1.75} />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block font-extrabold leading-6 text-brand-800">{w.label}</span>
                      <span className="block text-sm leading-5 text-ink-600">{w.hint}</span>
                    </span>
                  </Link>
                </li>
              );
            })}
          </ul>
          <p className="mt-4 text-sm leading-6 text-ink-700">تطوّع بدون مقابل مادي، بقدر وقتك، وتتوقف متى شئت.</p>
        </div>
      </div>
    </section>
  );
}

/** The same invitation in one line, for the signed-in home. */
export function VolunteerStrip() {
  return (
    <section className="flex flex-col gap-4 rounded-2xl border border-mint-100 bg-mint-50 p-5 sm:flex-row sm:items-center sm:gap-5 sm:p-6">
      <span className="flex size-13 shrink-0 items-center justify-center rounded-2xl bg-brand-900 text-mint-300">
        <HandHeart className="size-6.5" strokeWidth={1.75} />
      </span>
      <div className="min-w-0 flex-1">
        <h2 className="text-lg font-extrabold text-brand-800">الليلة، هناك من يقاوم وحده</h2>
        <p className="mt-0.5 leading-7 text-ink-700">ساعة منك قد تكون جواب دعائه.</p>
      </div>
      <Link href="/volunteer" className={btn("outline", "shrink-0")}>
        تطوّع معنا
        <ArrowLeft className="size-4.5" />
      </Link>
    </section>
  );
}
