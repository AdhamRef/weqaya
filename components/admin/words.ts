/** Small wording helpers shared by the admin pages. Safe on the server and the client. */
import { num } from "@/components/app-ui/kit";
import { DEVICE_LABELS, ROUTER_TYPE_LABELS } from "@/lib/types";
import { digitsOnly } from "@/lib/phone";

/** Arabic counts change the noun: «شخص واحد»، «شخصان»، «٣ أشخاص»، «١١ شخصًا»، «١٠٠ شخص». */
export function counted(n: number, w: { zero?: string; one: string; two: string; few: string; many: string; hundred?: string }): string {
  if (n === 0 && w.zero) return w.zero;
  if (n === 1) return w.one;
  if (n === 2) return w.two;
  const tail = n % 100;
  if (tail >= 3 && tail <= 10) return `${num(n)} ${w.few}`;
  if (tail >= 11) return `${num(n)} ${w.many}`;
  return `${num(n)} ${w.hundred ?? w.one.split(" ")[0]}`;
}

export const PROTECTIONS = { zero: "بدون حماية", one: "حماية واحدة", two: "حمايتان", few: "حمايات", many: "حماية" };
/** After a verb or «حذف»: «حذف حمايتين». */
export const PROTECTIONS_AFTER = { ...PROTECTIONS, two: "حمايتين" };
export const PEOPLE = { one: "شخص واحد", two: "شخصان", few: "أشخاص", many: "شخصًا" };
export const DEVICES = { zero: "بدون أجهزة", one: "جهاز واحد", two: "جهازان", few: "أجهزة", many: "جهازًا" };

/** What people pick in components/help/guided-form.tsx (TIMES). */
const TIMES: Record<string, string> = {
  asap: "في أقرب وقت",
  morning: "صباحًا (٩–١٢)",
  noon: "ظهرًا (١٢–٣)",
  afternoon: "عصرًا (٣–٦)",
  evening: "مساءً (٦–٩)",
  night: "ليلًا (٩–١١)",
};
export const timeLabel = (v: string | null) => (v ? (TIMES[v] ?? v) : null);

/** A known provider in words. Older requests may hold anything the person typed. */
export const routerLabel = (v: string | null) => {
  const text = v?.trim();
  return text ? ((ROUTER_TYPE_LABELS as Record<string, string>)[text.toLowerCase()] ?? text) : null;
};

export const devicesLabel = (list: string[]) =>
  list.map((d) => (d === "router" ? "الراوتر" : ((DEVICE_LABELS as Record<string, string>)[d] ?? d))).join("، ");

export const HELP_STATUS = [
  { value: "new", label: "جديد" },
  { value: "contacted", label: "تم التواصل" },
  { value: "scheduled", label: "مجدول" },
  { value: "done", label: "منجز" },
] as const;
export type HelpStatus = (typeof HELP_STATUS)[number]["value"];
export const helpStatusLabel = (v: string) => HELP_STATUS.find((s) => s.value === v)?.label ?? v;

export const helpGreeting = (name: string) => `السلام عليكم ${name}، معك فريق وقاية بخصوص طلب المساعدة في تركيب الحماية.`;
export const volunteerGreeting = (name: string) => `السلام عليكم ${name}، معك فريق وقاية. جزاك الله خيرًا على رغبتك في التطوع معنا.`;
export const greeting = (name: string) => `السلام عليكم ${name}، معك فريق وقاية.`;

/* ── Search ── */

const latinDigits = (s: string) =>
  s.replace(/[٠-٩]/g, (d) => String(d.charCodeAt(0) - 0x660)).replace(/[۰-۹]/g, (d) => String(d.charCodeAt(0) - 0x6f0));

/** One spelling for the letters people mix up: أ إ آ، ة ه، ى ي. */
const plain = (s: string) =>
  latinDigits(s)
    .toLowerCase()
    .replace(/[\u064B-\u0652\u0640]/g, "")
    .replace(/[أإآ]/g, "ا")
    .replace(/ة/g, "ه")
    .replace(/ى/g, "ي")
    .replace(/\s+/g, " ")
    .trim();

/** Names in any spelling; phones as ٠١٠…, 010…, 0020… or +20…. */
export function matcher(query: string): (row: { texts: (string | null)[]; phones: string[] }) => boolean {
  const q = plain(query);
  if (!q) return () => true;
  const digits = /^[\d\s+()-]+$/.test(q) ? digitsOnly(q).replace(/^0+/, "") : "";
  return ({ texts, phones }) =>
    texts.some((t) => t && plain(t).includes(q)) || (digits !== "" && phones.some((p) => digitsOnly(p).includes(digits)));
}

/** Whom a protection is for, said about its owner. */
const FOR: Record<string, string> = {
  self: "لنفسه",
  child: "لطفل",
  teen: "لمراهق",
  family: "لعائلته كلها",
  organization: "لجهة عمل",
  someone_else: "لشخص آخر",
  another_family: "لعائلة أخرى",
};
export const audienceFor = (v: string) => FOR[v] ?? v;

/** How many protections someone has. Only a count: whether they work is measured on the protections page. */
export const protectionCount = (n: number) => counted(n, PROTECTIONS);
