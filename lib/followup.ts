/** Whom to check on: protection that stopped, and setups left unfinished. Pure: no database, no secrets. */
import { latestPhone, type Phone } from "./device-stats";

export interface FollowPhone extends Phone {
  id: string;
  nextDnsId: string | null;
  protectionStartedAt: Date | null;
  protectionStoppedAt: Date | null;
  createdAt: Date;
  /** What the app says is still open. Empty from versions before 1.9, which don't say. */
  openSteps: string[];
  contactedAt: Date | null;
}

/** The steps that keep protection from being ended, in the app's order. */
export const ESSENTIAL_STEPS: Record<string, string> = {
  admin: "منع حذف التطبيق",
  guard: "حارس الحماية",
  alwaysOn: "التشغيل الدائم",
};
/** Why Android refused to start protection, from the app (vpn/VpnRefusal.kt), and what to tell them. */
export const REFUSALS: Record<string, { what: string; help: string }> = {
  vpnOther: {
    what: "تطبيق VPN آخر يعمل على الموبايل",
    help: "على الموبايل تطبيق VPN آخر، وأندرويد يسمح بواحد فقط. افتح إعدادات VPN، واضغط ⚙ بجانب التطبيق الآخر، وأوقف «VPN دائم التشغيل»، ثم شغّل الحماية من تطبيق وقاية.",
  },
  vpnClosed: {
    what: "أندرويد أغلق رسالة الموافقة، غالبًا بسبب VPN آخر دائم التشغيل",
    help: "السبب غالبًا تطبيق VPN آخر دائم التشغيل. افتح إعدادات VPN، واضغط ⚙ بجانب كل تطبيق غير وقاية، وأوقف «VPN دائم التشغيل»، ثم شغّل الحماية من تطبيق وقاية.",
  },
  vpnNotAllowed: {
    what: "الموبايل لا يسمح بتطبيقات VPN",
    help: "هذا الموبايل لا يسمح بتطبيقات VPN، ويمكن تشغيل الحماية من إعداداته. افتح تطبيق وقاية واضغط زر التشغيل، وستظهر لك الخطوات.",
  },
};
const KNOWN_STEPS = new Set([...Object.keys(ESSENTIAL_STEPS), ...Object.keys(REFUSALS), "battery"]);

/** Set while protection is off because Android refused it; the next running heartbeat clears it. */
export const refusalOf = (p: Pick<FollowPhone, "vpnRunning" | "openSteps">) =>
  p.vpnRunning ? undefined : p.openSteps.map((s) => REFUSALS[s]).find(Boolean);

export const cleanSteps = (raw: unknown): string[] | undefined =>
  Array.isArray(raw) ? [...KNOWN_STEPS].filter((s) => raw.includes(s)) : undefined;

const HOUR = 3600_000;
const DAY = 24 * HOUR;
/** A restart or a change of network comes back by itself. */
const SETTLE = HOUR / 2;
/** Setup can wait: after a message, they aren't listed as waiting again for a week. */
const SETUP_AGAIN = 7 * DAY;

export interface FollowUp {
  phone: FollowPhone;
  /** stopped: it told us. silent: no word for a day. steps: runs, but can be ended. never: never switched on. refused: tried, and Android said no. */
  kind: "stopped" | "silent" | "steps" | "never" | "refused";
  since: Date;
  contacted: boolean;
}

const everOn = (p: FollowPhone) => p.vpnRunning || (Boolean(p.nextDnsId) && !refusalOf(p)) || Boolean(p.protectionStoppedAt);

/** Whoever hasn't been written to first, then the longest waiting. */
export function followUps(all: FollowPhone[], now: number): { stopped: FollowUp[]; setup: FollowUp[] } {
  // A reinstall leaves the old copy behind, silent for good: keep the latest per person and model.
  const installs = new Map<string, FollowPhone[]>();
  for (const p of all) {
    const key = [p.ownerId, p.manufacturer, p.model].join("|").toLowerCase();
    installs.set(key, [...(installs.get(key) ?? []), p]);
  }
  const phones = [...installs.values()].map((copies) => latestPhone(copies)!);
  const covered = new Set(all.filter(everOn).map((p) => p.ownerId));

  const stopped: FollowUp[] = [];
  const setup: FollowUp[] = [];
  for (const phone of phones) {
    const seen = phone.lastSeenAt ?? phone.createdAt;
    const wrote = phone.contactedAt?.getTime() ?? 0;
    if (refusalOf(phone)) {
      // They are trying right now and can't: no waiting a day.
      setup.push({ phone, kind: "refused", since: seen, contacted: now - wrote < SETUP_AGAIN });
    } else if (!everOn(phone)) {
      // A parent may only follow from this phone: not a gap when another one is protected.
      if (!covered.has(phone.ownerId) && now - phone.createdAt.getTime() > DAY)
        setup.push({ phone, kind: "never", since: phone.createdAt, contacted: now - wrote < SETUP_AGAIN });
    } else if (!phone.vpnRunning) {
      // The app only offers its own switch to someone we released.
      if (phone.stoppedReason === "user") continue;
      const since = phone.protectionStoppedAt ?? seen;
      if (now - since.getTime() > SETTLE) stopped.push({ phone, kind: "stopped", since, contacted: wrote > since.getTime() });
    } else if (now - seen.getTime() > DAY) {
      stopped.push({ phone, kind: "silent", since: seen, contacted: wrote > seen.getTime() });
    } else if (phone.openSteps.some((s) => s in ESSENTIAL_STEPS)) {
      const since = phone.protectionStartedAt ?? phone.createdAt;
      if (now - since.getTime() > DAY) setup.push({ phone, kind: "steps", since, contacted: now - wrote < SETUP_AGAIN });
    }
  }
  const order = (a: FollowUp, b: FollowUp) => Number(a.contacted) - Number(b.contacted) || a.since.getTime() - b.since.getTime();
  return { stopped: stopped.sort(order), setup: setup.sort(order) };
}

export const waitingCount = (list: FollowUp[]) => list.filter((f) => !f.contacted).length;

/** What we write to the responsible person. Only the state of the protection: never a site, because we never look. */
export function followMessage(name: string, f: Pick<FollowUp, "kind"> & { phone?: FollowPhone }, phone: string, protection?: string | null): string {
  const hello = `السلام عليكم ${name}، معك فريق وقاية.`;
  const which = `${protection ? `حماية «${protection}» ` : "الحماية "}على موبايل ${phone}`;
  switch (f.kind) {
    case "stopped":
      return `${hello} لاحظنا أن ${which} متوقفة الآن. لتشغيلها افتح تطبيق وقاية واضغط زر التشغيل. ولو واجهتك مشكلة نساعدك خطوة بخطوة.`;
    case "silent":
      return `${hello} لم يصلنا خبر من ${which} منذ يوم أو أكثر. قد يكون الموبايل مغلقًا، أو توقفت الحماية. هل يمكنك فتح التطبيق عليه والتأكد؟`;
    case "steps":
      return `${hello} ${which} تعمل، وبقيت خطوة بسيطة حتى لا يمكن إيقافها. افتح تطبيق وقاية واضغط الخطوة التالية. ولو احتجت مساعدة فنحن معك.`;
    case "refused":
      return `${hello} لاحظنا أن ${which} لم تبدأ. ${(f.phone && refusalOf(f.phone)?.help) ?? "نساعدك خطوة بخطوة."} ولو احتجت مساعدة فنحن معك.`;
    case "never":
      return `${hello} سجّلت معنا ولم تعمل الحماية بعد على موبايل ${phone}. هل تحب أن نساعدك في تشغيلها؟`;
  }
}
