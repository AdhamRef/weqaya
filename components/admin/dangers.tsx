import { ActivityChart } from "@/components/dashboard/charts";
import { counted } from "@/components/admin/words";
import { num, Panel } from "@/components/app-ui/kit";
import { countDangers, DANGERS, lastDays, sum, type DangerDay, type DangerKind } from "@/lib/dangers";
import { dangerSource } from "@/lib/nextdns-api";
import { getDb } from "@/lib/prisma";
import { cairoDay } from "@/lib/protected-days";
import { nowMs } from "@/lib/protection-status";

const DAYS = 30;
const TIMES = { one: "مرة واحدة", two: "مرتين", few: "مرات", many: "مرة" };

const dayLabel = (day: string) =>
  new Intl.DateTimeFormat("ar-EG", { timeZone: "UTC", day: "numeric", month: "long" }).format(Date.parse(`${day}T00:00:00Z`));

/** What Weqaya really stopped, for everyone together. Never whose, and never which site. */
export async function Dangers() {
  const db = getDb();
  if (!db) return null;
  const now = nowMs();
  let stale = false;
  await countDangers(db, dangerSource, now).catch((err) => {
    console.error("admin today, dangers:", err);
    stale = true;
  });
  const rows = await db.dangerDay.findMany({ orderBy: { day: "asc" } }).catch((err) => {
    console.error("admin today, danger days:", err);
    return null;
  });
  return <DangersPanel rows={rows} today={cairoDay(now)} stale={stale} />;
}

export function DangersPanel({ rows, today, stale }: { rows: DangerDay[] | null; today: string; stale: boolean }) {
  if (!rows || rows.length === 0) {
    return (
      <Panel title="أخطار أوقفناها">
        <p className="py-6 text-center text-ink-600">تعذّر عدّ الأخطار الآن. حدّث الصفحة بعد قليل.</p>
      </Panel>
    );
  }
  const all = rows.reduce((n, r) => n + sum(r), 0);
  const days = lastDays(rows, today, DAYS);
  const month = days.reduce((n, d) => n + sum(d), 0);
  const week = days.slice(-7).reduce((n, d) => n + sum(d), 0);
  const kinds = Object.keys(DANGERS) as DangerKind[];

  return (
    <Panel title="أخطار أوقفناها" desc="كل زيارة لموقع ضار أوقفتها وقاية، عند الجميع معًا. لا نحسب الإعلانات ولا التطبيقات المحجوبة.">
      <div className="grid gap-x-10 gap-y-6 lg:grid-cols-[17rem_minmax(0,1fr)]">
        <div>
          <p className="text-5xl font-extrabold leading-none text-brand-800">{num(all)}</p>
          <p className="mt-2 text-sm leading-6 text-ink-600">منذ {dayLabel(rows[0].day)}</p>
          <dl className="mt-5 space-y-2.5 border-t border-border pt-4">
            <Row label="اليوم" value={sum(days[days.length - 1])} />
            <Row label="آخر ٧ أيام" value={week} />
          </dl>
          <dl className="mt-4 space-y-2.5 border-t border-border pt-4">
            {kinds.map((k) => (
              <Row key={k} label={DANGERS[k]} value={rows.reduce((n, r) => n + r[k], 0)} />
            ))}
          </dl>
          {stale && <p className="mt-4 text-sm leading-6 text-ink-600">لم نصل إلى آخر الأرقام الآن. قد يكون العدد أكبر.</p>}
        </div>
        <ActivityChart
          stoppedOnly
          days={days.map((d) => ({ label: dayLabel(d.day), total: sum(d), blocked: sum(d) }))}
          summary={month > 0 ? `في آخر ${num(DAYS)} يومًا أوقفنا الخطر ${counted(month, TIMES)}.` : `لم نوقف أي خطر في آخر ${num(DAYS)} يومًا.`}
        />
      </div>
    </Panel>
  );
}

function Row({ label, value }: { label: string; value: number }) {
  return (
    <div className="flex items-baseline justify-between gap-3">
      <dt className="text-ink-700">{label}</dt>
      <dd className="font-extrabold text-brand-800">{num(value)}</dd>
    </div>
  );
}
