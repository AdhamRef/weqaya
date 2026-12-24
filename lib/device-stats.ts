/** Phones in words, and which models have trouble. Pure: no database, no secrets. */

export interface Phone {
  deviceId: string;
  ownerId: string;
  name: string | null;
  manufacturer: string | null;
  model: string | null;
  androidVersion: string | null;
  vpnRunning: boolean;
  batteryOptimizationEnabled: boolean | null;
  lastSeenAt: Date | null;
  stoppedReason: string | null;
}

const code = (d: Pick<Phone, "manufacturer" | "model">): string => {
  const make = d.manufacturer?.trim() ?? "";
  const model = d.model?.trim() ?? "";
  if (!make || model.toLowerCase().startsWith(make.toLowerCase())) return model;
  return `${make[0].toUpperCase()}${make.slice(1)} ${model}`.trim();
};

/** «Galaxy A15 (Samsung SM-A155F)»: the name people know, then the exact model. */
export function deviceName(d: Pick<Phone, "name" | "manufacturer" | "model">): string {
  const exact = code(d);
  const name = d.name?.trim();
  if (!name || name.toLowerCase() === exact.toLowerCase() || name.toLowerCase() === d.model?.trim().toLowerCase()) {
    return exact || "موبايل أندرويد";
  }
  return exact ? `${name} (${exact})` : name;
}

/** The phone someone used last. */
export const latestPhone = <T extends Pick<Phone, "lastSeenAt">>(phones: T[]): T | undefined =>
  phones.reduce<T | undefined>((a, b) => (!a || (b.lastSeenAt?.getTime() ?? 0) > (a.lastSeenAt?.getTime() ?? 0) ? b : a), undefined);

/** The one it was sent from, or else the one they used last. */
export const phoneFor = <T extends Pick<Phone, "deviceId" | "lastSeenAt">>(phones: T[], deviceId?: string | null): T | undefined =>
  phones.find((p) => p.deviceId === deviceId) ?? latestPhone(phones);

/** A phone that's off for the night isn't a problem; a day of silence is. */
const SILENT_MS = 24 * 3600_000;

/** Reasons to stop (lib/review-reasons.ts) that mean something didn't work. */
const TROUBLE = new Set(["blocked", "internet", "phone"]);

export interface ModelPhone {
  phone: Phone;
  wrote: boolean;
  asked: boolean;
  stopped: boolean;
  silent: boolean;
}

export interface ModelRow {
  key: string;
  label: string;
  phones: ModelPhone[];
  troubled: number;
  wrote: number;
  asked: number;
  stopped: number;
  silent: number;
}

/**
 * Models with the most troubled phones first. Each phone counts once per person, however
 * often the app was reinstalled on it.
 */
export function modelTrouble(
  all: Phone[],
  problems: { userId: string; deviceId?: string | null }[],
  stops: { userId: string; deviceId: string; reason: string }[],
  now: number,
): ModelRow[] {
  const modelOf = (p: Phone) => code(p).toLowerCase();
  const slot = (p: Phone) => `${p.ownerId}|${modelOf(p)}`;
  const owned = new Map<string, Phone[]>();
  for (const p of all) owned.set(p.ownerId, [...(owned.get(p.ownerId) ?? []), p]);
  const slots = (list: { userId: string; deviceId?: string | null }[]) =>
    new Set(list.flatMap((x) => phoneFor(owned.get(x.userId) ?? [], x.deviceId) ?? []).map(slot));
  const wrote = slots(problems);
  const asked = slots(stops.filter((s) => TROUBLE.has(s.reason)));

  const installs = new Map<string, Phone[]>();
  for (const p of all) installs.set(slot(p), [...(installs.get(slot(p)) ?? []), p]);

  const models = new Map<string, ModelPhone[]>();
  for (const [key, copies] of installs) {
    const phone = latestPhone(copies)!;
    const silent = phone.vpnRunning && (!phone.lastSeenAt || now - phone.lastSeenAt.getTime() > SILENT_MS);
    const stopped = !phone.vpnRunning && (phone.stoppedReason === "killed" || phone.stoppedReason === "error");
    const model = modelOf(phone);
    models.set(model, [...(models.get(model) ?? []), { phone, wrote: wrote.has(key), asked: asked.has(key), stopped, silent }]);
  }

  const count = (list: ModelPhone[], what: (p: ModelPhone) => boolean) => list.filter(what).length;
  const isTroubled = (p: ModelPhone) => p.wrote || p.asked || p.stopped || p.silent;
  return [...models]
    .map(([key, phones]) => ({
      key,
      label: labelFor(phones.map((p) => p.phone)),
      phones: [...phones].sort((a, b) => Number(isTroubled(b)) - Number(isTroubled(a))),
      troubled: count(phones, isTroubled),
      wrote: count(phones, (p) => p.wrote),
      asked: count(phones, (p) => p.asked),
      stopped: count(phones, (p) => p.stopped),
      silent: count(phones, (p) => p.silent),
    }))
    .sort((a, b) => b.troubled - a.troubled || b.phones.length - a.phones.length || a.label.localeCompare(b.label));
}

/** A name two people share is the model's own; a single one may be what its owner called it. */
function labelFor(phones: Phone[]): string {
  const names = new Map<string, number>();
  for (const { name } of phones) if (name?.trim()) names.set(name.trim(), (names.get(name.trim()) ?? 0) + 1);
  const [best] = [...names].sort((a, b) => b[1] - a[1]);
  return deviceName({ ...phones[0], name: best && best[1] > 1 ? best[0] : null });
}
