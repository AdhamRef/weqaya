/**
 * «احمِ البيت كله»: the devices in a home, and what the person says about each.
 * Pure: the website's checklist runs it in the browser. The app has the same keys in
 * ui/setup/HomeChecklist.kt.
 */

/** The router comes first: one setup covers everything on the home Wi-Fi. */
export const HOME_DEVICES = [
  {
    key: "router",
    label: "الراوتر",
    note: "خطوة واحدة تحجب المواقع الإباحية والضارة عن كل ما يتصل بواي فاي البيت. لا تشمل باقة الموبايل.",
    icon: "Router",
    guides: ["router"],
  },
  { key: "phone", label: "الموبايل الأساسي", note: "الذي بدأت الحماية به.", icon: "Smartphone", guides: ["android", "iphone"] },
  {
    key: "phones",
    label: "باقي الموبايلات",
    note: "والتابلت أيضًا، حتى القديم الذي ما زال يتصل بالإنترنت.",
    icon: "TabletSmartphone",
    guides: ["android", "iphone"],
  },
  { key: "computer", label: "الكمبيوتر", note: "اللابتوب والمكتبي.", icon: "Laptop", guides: ["windows", "mac"] },
  { key: "tv", label: "التلفزيون", note: "لو يتصل بالإنترنت وفيه متصفح أو تطبيقات.", icon: "Tv", guides: ["tv"] },
] as const;

export type HomeDeviceKey = (typeof HOME_DEVICES)[number]["key"];
/** «تم» or «ليس عندنا». No mark at all: nothing said yet. */
export type HomeMark = "done" | "absent";
export type HomeMarks = Partial<Record<HomeDeviceKey, HomeMark>>;

export const isHomeDevice = (v: unknown): v is HomeDeviceKey => HOME_DEVICES.some((d) => d.key === v);
const isMark = (v: unknown): v is HomeMark => v === "done" || v === "absent";

/** A mark as sent by the website or the app. "none" takes one back: the app can't send null. */
export function readMark(device: unknown, mark: unknown): { device: HomeDeviceKey; mark: HomeMark | null } | null {
  if (!isHomeDevice(device)) return null;
  if (mark === "none") return { device, mark: null };
  return isMark(mark) ? { device, mark } : null;
}

/** Only the devices and marks we know, whatever the stored row holds. */
export function marksOf(row: Record<string, unknown> | null | undefined): HomeMarks {
  const marks: HomeMarks = {};
  for (const { key } of HOME_DEVICES) {
    const mark = row?.[key];
    if (isMark(mark)) marks[key] = mark;
  }
  return marks;
}

export function withMark(marks: HomeMarks, device: HomeDeviceKey, mark: HomeMark | null): HomeMarks {
  const next = { ...marks };
  if (mark) next[device] = mark;
  else delete next[device];
  return next;
}

/** How many they ticked, out of the devices they have. */
export function countMarks(marks: HomeMarks): { done: number; total: number } {
  const all = HOME_DEVICES.map((d) => marks[d.key]);
  return { done: all.filter((m) => m === "done").length, total: all.filter((m) => m !== "absent").length };
}
