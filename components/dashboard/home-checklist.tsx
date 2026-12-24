"use client";

import { startTransition, useOptimistic, useState } from "react";
import Link from "next/link";
import { Check, Headset } from "lucide-react";
import { markHomeDevice } from "@/app/dashboard/profiles/[id]/home-actions";
import { Panel, Pill, btn, num } from "@/components/app-ui/kit";
import { Icon } from "@/components/icon";
import { HOME_DEVICES, countMarks, withMark, type HomeDeviceKey, type HomeMark, type HomeMarks } from "@/lib/home-devices";
import { cn } from "@/lib/utils";

const GUIDE_LABEL: Record<string, string> = { android: "أندرويد", iphone: "آيفون / آيباد", windows: "ويندوز", mac: "ماك" };

/**
 * «احمِ البيت كله»: the other screens in the house, one row each. A tick is what the
 * person says, so it's navy, not the green we use for protection we can see working.
 */
export function HomeChecklist({
  nextDnsId,
  marks: saved,
  guidesHref,
}: {
  nextDnsId: string;
  /** null: couldn't be read. */
  marks: HomeMarks | null;
  /** The setup page; `&device=` opens one device's steps. */
  guidesHref: string | null;
}) {
  const [marks, change] = useOptimistic(saved ?? {}, (now, c: { device: HomeDeviceKey; mark: HomeMark | null }) => withMark(now, c.device, c.mark));
  const [failed, setFailed] = useState(false);
  const { done, total } = countMarks(marks);

  function set(device: HomeDeviceKey, mark: HomeMark | null) {
    setFailed(false);
    startTransition(async () => {
      change({ device, mark });
      const res = await markHomeDevice(nextDnsId, device, mark ?? "none").catch(() => ({ ok: false }));
      if (!res.ok) setFailed(true);
    });
  }

  return (
    <Panel title="احمِ البيت كله" desc="حماية جهاز واحد لا تكفي لو بجانبه شاشة أخرى مفتوحة. اضبط كل جهاز، ثم علّم عليه." flush>
      <ul className="divide-y divide-border border-y border-border">
        {HOME_DEVICES.map((d) => {
          const mark = marks[d.key];
          const first = d.key === "router";
          return (
            <li key={d.key} className={cn("px-5 py-4 lg:flex lg:items-center lg:gap-6", first && "bg-brand-50/60")}>
              <div className="flex min-w-0 flex-1 items-start gap-3.5">
                <span className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-brand-50 text-brand-600">
                  <Icon name={d.icon} className="size-5.5" />
                </span>
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1">
                    <h3 className="font-extrabold text-brand-800">{d.label}</h3>
                    {first && !mark && <Pill tone="info" dot={false}>ابدأ به</Pill>}
                  </div>
                  <p className="mt-0.5 text-sm leading-6 text-ink-600">{d.note}</p>
                  {guidesHref && mark !== "absent" && (
                    <p className="flex flex-wrap gap-x-5">
                      {d.guides.map((g) => (
                        <Link
                          key={g}
                          href={`${guidesHref}&device=${g}`}
                          aria-label={`خطوات ${d.label}${GUIDE_LABEL[g] ? `: ${GUIDE_LABEL[g]}` : ""}`}
                          className="inline-flex min-h-11 items-center text-sm font-bold text-brand-600 underline underline-offset-4 hover:text-brand-800"
                        >
                          {GUIDE_LABEL[g] ? `خطوات ${GUIDE_LABEL[g]}` : "افتح الخطوات"}
                        </Link>
                      ))}
                    </p>
                  )}
                </div>
              </div>
              {saved && (
                <div role="group" aria-label={d.label} className="mt-2 grid grid-cols-2 gap-2 lg:mt-0 lg:w-64 lg:shrink-0">
                  <Choice on={mark === "done"} onClick={() => set(d.key, mark === "done" ? null : "done")}>تم</Choice>
                  <Choice on={mark === "absent"} onClick={() => set(d.key, mark === "absent" ? null : "absent")}>ليس عندنا</Choice>
                </div>
              )}
            </li>
          );
        })}
      </ul>
      <div className="px-5 pb-3 pt-4 text-sm leading-6 text-ink-600">
        <p role="status" className="font-bold text-ink-700">
          {!saved
            ? "تعذّر تحميل علاماتك الآن. حدّث الصفحة بعد قليل."
            : failed
              ? "لم تُحفظ العلامة. حاول مرة أخرى."
              : done > 0 && `علّمت على ${num(done)} من ${num(total)}.`}
        </p>
        <p>العلامة تعني أنك ضبطت الجهاز بنفسك. نحن لا نفحصه من هنا.</p>
        <p className="flex flex-wrap items-center gap-x-2">
          <Headset className="size-4.5 text-ink-500" />
          التركيب صعب عليك؟
          <Link href="/help" className="inline-flex min-h-11 items-center font-bold text-brand-600 underline underline-offset-4 hover:text-brand-800">
            نركّبها معك
          </Link>
        </p>
      </div>
    </Panel>
  );
}

function Choice({ on, onClick, children }: { on: boolean; onClick: () => void; children: React.ReactNode }) {
  return (
    <button type="button" aria-pressed={on} onClick={onClick} className={btn("outline", cn("px-3", on && "border-brand-500 bg-brand-50 text-brand-800"))}>
      {on && <Check className="size-4.5" strokeWidth={3} />}
      {children}
    </button>
  );
}
