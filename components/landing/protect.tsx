"use client";

import { useState } from "react";
import { Globe, House, Lock, ShieldCheck, type LucideIcon } from "lucide-react";
import { PhoneShot } from "@/components/landing/phone-shot";
import { cn } from "@/lib/utils";

const PARTS: { icon: LucideIcon; title: string; text: string; src: string; alt: string }[] = [
  {
    icon: ShieldCheck,
    title: "الإباحية محجوبة من أول يوم",
    text: "ومعها ما تختاره: القمار، والمواعدة، والعنف، وتطبيقات مثل X وReddit.",
    src: "/app/block.webp",
    alt: "شاشة «ما الذي نحجبه؟» في تطبيق وقاية",
  },
  {
    icon: Globe,
    title: "موقع يقلقك؟ اكتبه بنفسك",
    text: "تضيف أي موقع بالاسم، ويُحجب على أجهزتك.",
    src: "/app/sites.webp",
    alt: "شاشة إضافة المواقع التي تريد حجبها",
  },
  {
    icon: Lock,
    title: "قفل يحميك من لحظة ضعف",
    text: "إيقاف أي حجب ينتظر ٣ أيام. ولو أردت، تقفله قفلًا نهائيًا لا يُفتح.",
    src: "/app/lock.webp",
    alt: "شاشة القفل النهائي في تطبيق وقاية",
  },
  {
    icon: House,
    title: "كل أجهزة البيت، لا موبايل واحد",
    text: "الكمبيوتر والآيفون والراوتر، بدليل مصوّر لكل جهاز.",
    src: "/app/devices.webp",
    alt: "شاشة أجهزة البيت ودليل كل جهاز",
  },
];

/** What it does, shown in the app itself: each line opens its real screen. */
export function Protect() {
  const [open, setOpen] = useState(0);
  return (
    <section id="protect" className="scroll-mt-16 bg-white py-20 sm:py-32">
      <div className="mx-auto grid max-w-6xl items-start gap-9 px-5 sm:px-6 lg:grid-cols-[1.15fr_0.85fr] lg:gap-x-16 lg:gap-y-0">
        <h2 className="text-balance text-4xl font-extrabold leading-snug text-brand-800 sm:text-[3.375rem] sm:leading-snug">
          أنت تختار ما يُغلق، ووقاية يحرس الباب
        </h2>
          <ul className="lg:col-start-1">
            {PARTS.map((p, i) => {
              const on = i === open;
              return (
                <li key={p.src} className="border-b border-ink-200 last:border-0">
                  <button
                    type="button"
                    aria-pressed={on}
                    onClick={() => setOpen(i)}
                    className="group flex w-full cursor-pointer items-start gap-4 py-5 text-start sm:gap-5 sm:py-6"
                  >
                    <span
                      className={cn(
                        "flex size-12 shrink-0 items-center justify-center rounded-2xl transition-colors duration-300",
                        on ? "bg-brand-800 text-mint-200" : "bg-mint-50 text-teal-700 group-hover:bg-mint-100",
                      )}
                    >
                      <p.icon className="size-6" strokeWidth={1.75} />
                    </span>
                    <span>
                      <span className={cn("block text-xl font-extrabold leading-8 transition-colors sm:text-2xl sm:leading-10", on ? "text-brand-800" : "text-ink-600 group-hover:text-brand-700")}>
                        {p.title}
                      </span>
                      <span className="mt-1 block max-w-md text-pretty text-base leading-8 text-ink-600">{p.text}</span>
                    </span>
                  </button>
                </li>
              );
            })}
          </ul>

        <div className="relative row-start-2 flex justify-center rounded-4xl bg-linear-to-b from-mint-100 to-teal-100 px-6 pt-9 lg:col-start-2 lg:row-span-2 lg:row-start-1 lg:pt-16">
          <div className="relative h-[21rem] w-64 overflow-hidden sm:h-[33rem] sm:w-76">
            {PARTS.map((p, i) => (
              <div
                key={p.src}
                aria-hidden={i !== open}
                className={cn("absolute inset-x-0 top-1 transition duration-500 ease-out", i === open ? "opacity-100" : "translate-y-8 opacity-0")}
              >
                <PhoneShot src={p.src} alt={p.alt} className="mx-auto w-62 sm:w-74" />
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
