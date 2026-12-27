/**
 * Someone's way to a working protection: what they did, what got in the way, and what
 * would help. Pure: no database, no secrets. Written by lib/journey-log.ts.
 */
import { ESSENTIAL_STEPS, REFUSALS, refusalOf, type FollowPhone } from "./followup";
import { latestPhone } from "./device-stats";

export type EventTone = "good" | "bad" | "plain";

/** The app's setup steps, by the ids it sends (StepId and GuardStep in the app). */
export const STEPS: Record<string, string> = {
  admin: ESSENTIAL_STEPS.admin,
  guard: ESSENTIAL_STEPS.guard,
  usage: "حارس الحماية: الوصول إلى بيانات الاستخدام",
  overlay: "حارس الحماية: الظهور فوق التطبيقات",
  alwaysOn: ESSENTIAL_STEPS.alwaysOn,
  battery: "توفير البطارية",
  vendor: "التشغيل التلقائي",
};

const STOPS: Record<string, string> = {
  user: "أوقف الحماية من التطبيق",
  revoked: "توقفت الحماية من إعدادات الموبايل، أو شغّل VPN آخر",
  killed: "أغلق الموبايل التطبيق وتوقفت الحماية",
  error: "توقفت الحماية بسبب عطل",
};

const step = (d: string) => `«${STEPS[d] ?? d}»`;
const VENDOR_HELP = "بعض الموبايلات تغلق التطبيقات في الخلفية. ساعده في خطوتي «توفير البطارية» و«التشغيل التلقائي».";

interface Kind {
  tone: EventTone;
  text: (detail: string) => string;
  /** What the team can do about it. */
  help?: (detail: string) => string | undefined;
  /** The details it may carry. Anything else is refused: it comes from the phone. */
  details?: string[];
  /** Sent by the app; the rest is noticed on the server. */
  fromApp?: boolean;
}

const steps = Object.keys(STEPS);

export const EVENTS: Record<string, Kind> = {
  opened: { tone: "plain", fromApp: true, details: steps, text: (d) => `فتح خطوة ${step(d)}` },
  missed: {
    tone: "bad",
    fromApp: true,
    details: steps,
    text: (d) => `رجع من خطوة ${step(d)} ولم تكتمل`,
    help: (d) => `اتصل به وافتحا معًا خطوة ${step(d)} من التطبيق.`,
  },
  unavailable: {
    tone: "bad",
    fromApp: true,
    details: steps,
    text: (d) => `لم تُفتح صفحة الإعدادات لخطوة ${step(d)}`,
    help: () => "صفحة هذه الخطوة غير موجودة على موبايله. اطلب منه صورة من الإعدادات لترشده إلى مكانها.",
  },
  greyed: {
    tone: "bad",
    fromApp: true,
    details: ["guard"],
    text: () => "زر «حارس الحماية» لا يعمل على موبايله",
    help: () => "لا يحتاج إلى شيء هنا: التطبيق تخطّى هذه الخطوة. تأكد أن «منع حذف التطبيق» مكتملة.",
  },
  confirmed: { tone: "good", fromApp: true, details: steps, text: (d) => `قال إنه أكمل خطوة ${step(d)}` },
  declined: {
    tone: "bad",
    fromApp: true,
    text: () => "ظهرت رسالة أندرويد ولم يوافق عليها",
    help: () => "اشرح له أن رسالة أندرويد عن VPN عادية، وأن تصفحه لا يمر بنا، ثم يضغط «موافق».",
  },
  startFailed: {
    tone: "bad",
    fromApp: true,
    text: () => "ضغط «شغّل الحماية» ولم تبدأ",
    help: () => "اطلب منه إعادة تشغيل الموبايل ثم المحاولة. ولو تكرر فأرسل لنا طراز الموبايل.",
  },
  refused: {
    tone: "bad",
    details: Object.keys(REFUSALS),
    text: (d) => `حاول تشغيل الحماية ولم تبدأ: ${REFUSALS[d]?.what ?? "منعها الموبايل"}`,
    help: (d) => REFUSALS[d]?.help,
  },
  started: { tone: "good", text: () => "عملت الحماية" },
  stopped: {
    tone: "bad",
    details: Object.keys(STOPS),
    text: (d) => STOPS[d] ?? "توقفت الحماية",
    help: (d) => (d === "killed" || d === "error" ? VENDOR_HELP : "اسأله هل أوقفها بنفسه أم شغّل تطبيق VPN آخر، ثم يضغط «شغّل الحماية»."),
  },
  returned: { tone: "plain", text: () => "عاد الموبايل بعد يوم أو أكثر بلا خبر" },
  stepDone: { tone: "good", details: steps, text: (d) => `اكتملت خطوة ${step(d)}` },
  stepLost: {
    tone: "bad",
    details: steps,
    text: (d) => `كانت خطوة ${step(d)} مكتملة ثم أُلغيت`,
    help: (d) => `اطلب منه فتح التطبيق وإكمال خطوة ${step(d)} مرة أخرى.`,
  },
  loginFailed: {
    tone: "bad",
    details: ["app", "web"],
    text: (d) => `كتب كلمة مرور غير صحيحة ${d === "web" ? "في الموقع" : "في التطبيق"}`,
    help: () => "ربما نسي كلمة المرور. تواصل معه على رقمه وساعده في الدخول.",
  },
  provisionFailed: {
    tone: "bad",
    text: () => "أنشأ حسابه ولم نستطع تجهيز حمايته",
    help: () => "العطل كان عندنا. اطلب منه الدخول من الموقع وإكمال الأسئلة مرة أخرى.",
  },
};

export interface AppEvent {
  kind: string;
  detail: string;
  at: Date;
}

const DAY = 24 * 3600_000;

/** What a phone says happened, checked: only kinds it may send, and a sane time. */
export function cleanEvents(raw: unknown, now: number): AppEvent[] {
  if (!Array.isArray(raw)) return [];
  return raw.slice(-40).flatMap((e) => {
    const { kind, detail, at } = (e ?? {}) as Record<string, unknown>;
    const known = typeof kind === "string" && Object.hasOwn(EVENTS, kind) ? EVENTS[kind] : undefined;
    if (!known?.fromApp) return [];
    const what = typeof detail === "string" ? detail : "";
    if (known.details ? !known.details.includes(what) : what !== "") return [];
    const when = typeof at === "number" && at > now - 30 * DAY && at < now ? at : now;
    return [{ kind: kind as string, detail: what, at: new Date(when) }];
  });
}

interface Before {
  vpnRunning: boolean;
  openSteps: string[];
  lastSeenAt: Date | null;
}

/**
 * What a report from the phone changes. `openSteps` undefined: it didn't say.
 * Steps only count while protection runs: before that, all of them are open.
 */
export function changes(
  before: Before | null,
  after: { vpnRunning: boolean; openSteps?: string[]; stoppedReason?: string | null },
  now: number,
): Omit<AppEvent, "at">[] {
  const out: Omit<AppEvent, "at">[] = [];
  const add = (kind: string, detail = "") => out.push({ kind, detail });
  if (after.stoppedReason) {
    if (before?.vpnRunning) add("stopped", after.stoppedReason in STOPS ? after.stoppedReason : "error");
    return out;
  }
  if (!after.vpnRunning) {
    for (const s of after.openSteps ?? []) if (s in REFUSALS) add("refused", s);
    return out;
  }
  if (!before?.vpnRunning) {
    add("started");
    return out;
  }
  if (before.lastSeenAt && now - before.lastSeenAt.getTime() > DAY) add("returned");
  if (after.openSteps) {
    for (const s of before.openSteps) if (s in STEPS && !after.openSteps.includes(s)) add("stepDone", s);
    for (const s of after.openSteps) if (s in STEPS && !before.openSteps.includes(s)) add("stepLost", s);
  }
  return out;
}

/* ── Reading it ── */

export interface LogRow {
  deviceId: string | null;
  kind: string;
  detail: string;
  count: number;
  at: Date;
  lastAt: Date;
}

export interface Moment {
  at: Date;
  text: string;
  tone: EventTone;
  help?: string;
  count: number;
  deviceId?: string | null;
}

export const describe = (r: LogRow): Moment | null => {
  const kind = EVENTS[r.kind];
  return kind
    ? { at: r.lastAt, text: kind.text(r.detail), tone: kind.tone, help: kind.help?.(r.detail), count: r.count, deviceId: r.deviceId }
    : null;
};

/** What we knew before the log began, or never needed a log for. */
export interface Known {
  joinedAt: Date;
  protectionAt: Date | null;
  phones: FollowPhone[];
  messages?: Date[];
  requests?: { at: Date; kind: string }[];
  help?: Date[];
}

/** Everything in order, the newest first. */
export function timeline(known: Known, log: LogRow[]): Moment[] {
  const plain = (at: Date, text: string, tone: EventTone = "plain", deviceId?: string): Moment => ({ at, text, tone, count: 1, deviceId });
  const logged = (deviceId: string, kind: string, at: Date) =>
    log.some((r) => r.deviceId === deviceId && r.kind === kind && Math.abs(r.lastAt.getTime() - at.getTime()) < 120_000);
  const out: Moment[] = [plain(known.joinedAt, "أنشأ حسابه")];
  if (known.protectionAt) out.push(plain(known.protectionAt, "جهّز حمايته", "good"));
  for (const p of known.phones) {
    out.push(plain(p.createdAt, "فتح التطبيق بحسابه على موبايل", "plain", p.deviceId));
    if (p.vpnRunning && p.protectionStartedAt && !logged(p.deviceId, "started", p.protectionStartedAt))
      out.push(plain(p.protectionStartedAt, EVENTS.started.text(""), "good", p.deviceId));
    if (p.protectionStoppedAt && !logged(p.deviceId, "stopped", p.protectionStoppedAt))
      out.push({ ...plain(p.protectionStoppedAt, EVENTS.stopped.text(p.stoppedReason ?? ""), "bad", p.deviceId) });
    if (p.contactedAt) out.push(plain(p.contactedAt, "تواصل معه الفريق", "plain", p.deviceId));
  }
  for (const at of known.messages ?? []) out.push(plain(at, "أرسل رسالة من التطبيق"));
  for (const r of known.requests ?? []) out.push(plain(r.at, r.kind === "delete" ? "طلب حذف حسابه" : "طلب إيقاف الحماية"));
  for (const at of known.help ?? []) out.push(plain(at, "طلب مساعدة في التركيب"));
  return [...out, ...log.flatMap((r) => describe(r) ?? [])].sort((a, b) => b.at.getTime() - a.at.getTime());
}

/** How far they got. */
export const STAGES = ["أنشأ حسابه", "جهّز حمايته", "فتح التطبيق", "شغّل الحماية", "أكمل الخطوات"] as const;

export interface Standing {
  /** How many of STAGES are behind them. */
  reached: number;
  state: "stuck" | "fine" | "idle";
  /** Where they stand now, in a line. */
  now: string;
  /** What would help, when something would. */
  help?: string;
  /** Since when, for whoever waits longest. */
  since: Date;
}

/**
 * Where someone stands today. The latest phone speaks for them, unless another one runs.
 * `log` is theirs only, in any order.
 */
export function standing(known: Pick<Known, "joinedAt" | "protectionAt" | "phones">, log: LogRow[], now: number, webWorks = false): Standing {
  const { phones } = known;
  const awake = (p: FollowPhone) => p.vpnRunning && Boolean(p.lastSeenAt) && now - p.lastSeenAt!.getTime() < DAY;
  const phone = latestPhone(phones.filter(awake)) ?? latestPhone(phones);
  const newest = [...log].sort((a, b) => b.lastAt.getTime() - a.lastAt.getTime());
  const problem = newest.find((r) => EVENTS[r.kind]?.tone === "bad" && (!r.deviceId || r.deviceId === phone?.deviceId));

  if (!phone) {
    if (webWorks) return { reached: 4, state: "fine", now: "الحماية تعمل من الموقع، بدون التطبيق", since: known.joinedAt };
    if (problem && now - problem.lastAt.getTime() < 14 * DAY) {
      const p = describe(problem)!;
      return { reached: known.protectionAt ? 2 : 1, state: "stuck", now: p.text, help: p.help, since: p.at };
    }
    return known.protectionAt
      ? { reached: 2, state: "idle", now: "جهّز حمايته ولم يفتح التطبيق", help: "أرسل له رابط التطبيق واسأله هل واجه صعوبة في تحميله.", since: known.protectionAt }
      : { reached: 1, state: "idle", now: "أنشأ حسابه ولم يجهّز حماية", help: "اسأله هل يريد أن تجهّزها معه.", since: known.joinedAt };
  }

  const seen = phone.lastSeenAt ?? phone.createdAt;
  if (awake(phone)) {
    const open = phone.openSteps.filter((s) => s in ESSENTIAL_STEPS);
    if (open.length === 0) return { reached: 5, state: "fine", now: "الحماية تعمل وكل الخطوات مكتملة", since: phone.protectionStartedAt ?? seen };
    const tried = newest.find((r) => ["missed", "unavailable", "greyed"].includes(r.kind) && r.deviceId === phone.deviceId && now - r.lastAt.getTime() < 14 * DAY);
    const hit = tried && describe(tried);
    return {
      reached: 4,
      state: hit ? "stuck" : "idle",
      now: hit?.text ?? `الحماية تعمل، وبقي: ${open.map((s) => ESSENTIAL_STEPS[s]).join("، ")}`,
      help: hit?.help ?? "ذكّره بفتح التطبيق وإكمال الخطوة التالية.",
      since: hit?.at ?? phone.protectionStartedAt ?? seen,
    };
  }

  const refusal = refusalOf(phone);
  if (refusal) return { reached: 3, state: "stuck", now: EVENTS.refused.text(phone.openSteps.find((s) => s in REFUSALS)!), help: refusal.help, since: seen };
  if (phone.vpnRunning)
    return { reached: 4, state: "stuck", now: "لم يصلنا خبر من موبايله منذ يوم أو أكثر", help: `قد يكون الموبايل مغلقًا. اطلب منه فتح التطبيق. ${VENDOR_HELP}`, since: seen };
  if (phone.protectionStoppedAt) {
    if (phone.stoppedReason === "user") return { reached: 4, state: "idle", now: EVENTS.stopped.text("user"), since: phone.protectionStoppedAt };
    return {
      reached: 4,
      state: "stuck",
      now: EVENTS.stopped.text(phone.stoppedReason ?? ""),
      help: EVENTS.stopped.help!(phone.stoppedReason ?? ""),
      since: phone.protectionStoppedAt,
    };
  }
  const hit = problem && describe(problem);
  return hit
    ? { reached: 3, state: "stuck", now: hit.text, help: hit.help, since: hit.at }
    : { reached: 3, state: "stuck", now: "فتح التطبيق ولم يشغّل الحماية", help: "اسأله ماذا يظهر له عند الضغط على «شغّل الحماية».", since: phone.createdAt };
}

/** The problems only, the newest first. */
export const problems = (log: LogRow[]): Moment[] =>
  log
    .flatMap((r) => describe(r) ?? [])
    .filter((m) => m.tone === "bad")
    .sort((a, b) => b.at.getTime() - a.at.getTime());
