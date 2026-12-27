import { Check, CircleAlert, Dot } from "lucide-react";
import { Panel, Pill, num } from "@/components/app-ui/kit";
import { STAGES, type Moment, type Standing } from "@/lib/journey";
import { timeSince } from "@/lib/protection-status";
import { cn } from "@/lib/utils";

export const STATE = {
  stuck: { label: "يحتاج مساعدة", tone: "wait" },
  idle: { label: "لم يكمل", tone: "quiet" },
  fine: { label: "كل شيء يعمل", tone: "good" },
} as const;

/** The five steps from signing up to a finished setup, and how far they got. */
export function Stages({ reached, className }: { reached: number; className?: string }) {
  return (
    <div className={className}>
      <div aria-hidden className="flex gap-1">
        {STAGES.map((s, i) => (
          <span key={s} className={cn("h-1.5 flex-1 rounded-full", i < reached ? "bg-teal-400" : "bg-ink-100")} />
        ))}
      </div>
      <p className="mt-1.5 text-sm leading-6 text-ink-600">
        وصل إلى الخطوة {num(reached)} من {num(STAGES.length)}: {STAGES[reached - 1]}
      </p>
    </div>
  );
}

export const times = (n: number) => (n < 2 ? "" : n === 2 ? " (مرتين)" : ` (${num(n)} ${n <= 10 ? "مرات" : "مرة"})`);

const clock = (at: Date) =>
  new Intl.DateTimeFormat("ar-EG", { timeZone: "Africa/Cairo", day: "numeric", month: "short", hour: "numeric", minute: "2-digit" }).format(at);

/** A person's whole way with us: where they stand, what helps, then everything that happened. */
export function JourneyPanel({ standing: s, moments, phones, now }: { standing: Standing; moments: Moment[]; phones: Map<string, string>; now: number }) {
  const bad = moments.filter((m) => m.tone === "bad");
  return (
    <Panel title="رحلته مع وقاية" action={<Pill tone={STATE[s.state].tone}>{STATE[s.state].label}</Pill>}>
      <Stages reached={s.reached} />
      <div className="mt-4">
        <p className="font-extrabold leading-7 text-brand-800">{s.now}</p>
        <p className="text-sm leading-6 text-ink-600">{timeSince(s.since.toISOString(), now)}</p>
        {s.help && (
          <p className="mt-2 leading-7 text-ink-700">
            <span className="font-bold text-brand-800">كيف تساعده: </span>
            {s.help}
          </p>
        )}
      </div>

      <h3 className="mt-6 border-t border-border pt-5 font-extrabold text-brand-800">المشاكل التي واجهها</h3>
      {bad.length === 0 ? (
        <p className="mt-1 text-sm leading-6 text-ink-600">لم تُسجَّل له مشكلة. خطوات الإعداد نفسها تُسجَّل من إصدار التطبيق ١٫١٢٫٤.</p>
      ) : (
        <Moments list={bad.slice(0, 5)} phones={phones} />
      )}

      <details className="mt-5 border-t border-border pt-2">
        <summary className="flex min-h-11 cursor-pointer items-center font-bold text-brand-600 hover:underline">كل ما حدث بالترتيب ({num(moments.length)})</summary>
        <Moments list={moments} phones={phones} />
      </details>
    </Panel>
  );
}

function Moments({ list, phones }: { list: Moment[]; phones: Map<string, string> }) {
  return (
    <ol className="mt-3 space-y-3">
      {list.map((m, i) => {
        const Icon = m.tone === "bad" ? CircleAlert : m.tone === "good" ? Check : Dot;
        // Which phone only matters to someone who has more than one.
        const phone = phones.size > 1 && m.deviceId ? phones.get(m.deviceId) : null;
        return (
          <li key={i} className="flex gap-3">
            <Icon className={cn("mt-1 size-5 shrink-0", m.tone === "bad" ? "text-amber-700" : m.tone === "good" ? "text-mint-700" : "text-ink-400")} />
            <div className="min-w-0">
              <p className="leading-7 text-ink-800">
                {m.text}
                {times(m.count)}
              </p>
              <p className="text-sm leading-6 text-ink-600">
                {clock(m.at)}
                {phone && (
                  <>
                    ، <bdi>{phone}</bdi>
                  </>
                )}
              </p>
            </div>
          </li>
        );
      })}
    </ol>
  );
}
