import { Megaphone } from "lucide-react";
import { counted, PEOPLE } from "@/components/admin/words";
import { NewLink } from "@/components/admin/marketing/new-link";
import { LinkTools, type ToolLink } from "@/components/admin/marketing/link-tools";
import { Empty, num, Panel, Pill } from "@/components/app-ui/kit";
import type { LinkRow } from "@/lib/admin-marketing";
import { costEach, HEARD_FROM, KINDS, type HeardFrom, type Kept, type Results } from "@/lib/marketing";

export type ViewLink = LinkRow & ToolLink;

/** Names and links come with their numbers beside them. Never who came from where. */
export function MarketingView({ links, rest, heard }: { links: ViewLink[]; rest: Results; heard: { id: HeardFrom; people: number }[] }) {
  const byWorth = [...links].sort((a, b) => b.protectedPeople - a.protectedPeople || b.accounts - a.accounts || b.clicks - a.clicks);
  const shown = byWorth.filter((l) => !l.hidden && l.kind);
  const ours = byWorth.filter((l) => !l.kind);
  const hidden = byWorth.filter((l) => l.hidden);
  const said = heard.reduce((n, h) => n + h.people, 0);

  return (
    <div className="space-y-6">
      <NewLink />

      <Panel
        flush
        title="روابطك"
        desc="الأكثر حماية للناس أولًا. «بقوا محميين» تعني أن الحماية ظلت تعمل بعد ٧ أيام أو ٣٠ يومًا من التسجيل."
      >
        {shown.length === 0 ? (
          <Empty icon={Megaphone} title="لم تنشئ أي رابط بعد">
            أنشئ رابطًا لكل مؤثر أو منشور، ثم أرسله لصاحبه. تظهر نتائجه هنا.
          </Empty>
        ) : (
          <Rows links={shown} />
        )}
      </Panel>

      <Panel flush title="من شارك وقاية مع غيره" desc="من ضغطوا زر المشاركة في التطبيق أو الموقع، ومن جاء عن طريقهم.">
        <Rows links={ours} />
      </Panel>

      <div className="grid items-start gap-6 lg:grid-cols-2">
        <Panel title="كيف عرف الناس وقاية؟" desc="إجاباتهم عند التسجيل. تكشف من سمع عنك ثم بحث بنفسه، وهذا لا يظهر في أي رابط.">
          {said === 0 ? (
            <p className="py-6 text-center text-ink-600">لا توجد إجابات بعد. السؤال جديد، واختياري عند التسجيل.</p>
          ) : (
            <ul className="space-y-3.5">
              {heard.map((h) => (
                <li key={h.id}>
                  <div className="flex items-baseline justify-between gap-3">
                    <span className="text-ink-700">{HEARD_FROM[h.id]}</span>
                    <span className="font-extrabold text-brand-800">{num(h.people)}</span>
                  </div>
                  <div aria-hidden className="mt-1.5 h-2 overflow-hidden rounded-full bg-ink-100">
                    <div className="h-full rounded-full bg-brand-500" style={{ width: `${(h.people / heard[0].people) * 100}%` }} />
                  </div>
                </li>
              ))}
            </ul>
          )}
        </Panel>

        <Panel title="جاؤوا بدون رابط" desc="كل من سجّل قبل هذه الروابط، أو وصل إلى وقاية بنفسه.">
          <dl className="grid grid-cols-2 gap-x-4 gap-y-5">
            <Figure label="أنشؤوا حسابًا" value={num(rest.accounts)} />
            <Figure label="شغّلوا الحماية" value={num(rest.protectedPeople)} />
            <KeptFigure label="بقوا محميين ٧ أيام" kept={rest.week} />
            <KeptFigure label="بقوا محميين ٣٠ يومًا" kept={rest.month} />
          </dl>
        </Panel>
      </div>

      {hidden.length > 0 && (
        <details className="group rounded-2xl border border-border bg-white shadow-soft">
          <summary className="flex min-h-14 cursor-pointer items-center px-5 font-bold text-brand-700">روابط مخفية ({num(hidden.length)})</summary>
          <Rows links={hidden} />
        </details>
      )}
    </div>
  );
}

function Rows({ links }: { links: ViewLink[] }) {
  return (
    <ul className="divide-y divide-border border-t border-border">
      {links.map((l) => {
        const each = costEach(l.cost, l.protectedPeople);
        return (
          <li key={l.code} className="px-5 py-5">
            <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1.5">
              <h3 className="text-lg font-extrabold leading-7 text-brand-800">{l.name}</h3>
              {l.kind && (
                <Pill tone="info" dot={false}>
                  {KINDS[l.kind]}
                </Pill>
              )}
            </div>
            <LinkTools link={l} />
            <dl className="mt-4 grid grid-cols-2 gap-x-4 gap-y-5 sm:grid-cols-3 lg:grid-cols-6">
              <Figure label="فتحوا الرابط" value={num(l.clicks)} />
              <Figure label="أنشؤوا حسابًا" value={num(l.accounts)} />
              <Figure label="شغّلوا الحماية" value={num(l.protectedPeople)} />
              <KeptFigure label="بقوا محميين ٧ أيام" kept={l.week} />
              <KeptFigure label="بقوا محميين ٣٠ يومًا" kept={l.month} />
              {l.kind && (
                <Figure
                  label="تكلفة كل شخص محمي"
                  value={each !== null ? `${num(each)} ج.م` : "—"}
                  hint={l.cost === 0 ? "لم تكتب تكلفة" : each === null ? `دفعت ${num(l.cost)} ج.م` : `من ${num(l.cost)} ج.م`}
                />
              )}
            </dl>
          </li>
        );
      })}
    </ul>
  );
}

function Figure({ label, value, hint }: { label: string; value: string; hint?: string }) {
  return (
    <div>
      <dt className="text-sm leading-5 text-ink-600">{label}</dt>
      <dd className="mt-1 text-2xl font-extrabold leading-8 text-brand-800">{value}</dd>
      {hint && <dd className="text-sm leading-5 text-ink-500">{hint}</dd>}
    </div>
  );
}

function KeptFigure({ label, kept }: { label: string; kept: Kept }) {
  return kept.of === 0 ? (
    <Figure label={label} value="—" hint="لم تمر المدة بعد" />
  ) : (
    <Figure label={label} value={num(kept.kept)} hint={`من ${counted(kept.of, { ...PEOPLE, two: "شخصين" })}`} />
  );
}
