/**
 * The home checklist that app 1.9.0 shows in its «الأجهزة» tab. Neither the website nor newer
 * versions have it: this stays, with its API, only so that version keeps working.
 */

export const HOME_DEVICES = ["router", "phone", "phones", "computer", "tv"] as const;

export type HomeDeviceKey = (typeof HOME_DEVICES)[number];
/** «تم» or «ليس عندنا». No mark at all: nothing said yet. */
export type HomeMark = "done" | "absent";
export type HomeMarks = Partial<Record<HomeDeviceKey, HomeMark>>;

export const isHomeDevice = (v: unknown): v is HomeDeviceKey => HOME_DEVICES.some((key) => key === v);
const isMark = (v: unknown): v is HomeMark => v === "done" || v === "absent";

/** A mark as sent by the app. "none" takes one back: the app can't send null. */
export function readMark(device: unknown, mark: unknown): { device: HomeDeviceKey; mark: HomeMark | null } | null {
  if (!isHomeDevice(device)) return null;
  if (mark === "none") return { device, mark: null };
  return isMark(mark) ? { device, mark } : null;
}

/** Only the devices and marks we know, whatever the stored row holds. */
export function marksOf(row: Record<string, unknown> | null | undefined): HomeMarks {
  const marks: HomeMarks = {};
  for (const key of HOME_DEVICES) {
    const mark = row?.[key];
    if (isMark(mark)) marks[key] = mark;
  }
  return marks;
}
