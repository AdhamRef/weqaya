/** Offers to volunteer. SERVER ONLY, and auth-free: callers check who is asking first. */
import type { PrismaClient } from "@prisma/client";
import { isValidPhone, normalizePhone } from "@/lib/phone";
import { AGES, GENDERS, HOURS, MAX_NOTE, OCCUPATIONS, SKILLS, WAYS } from "@/lib/volunteer-ways";

const text = (value: unknown, max: number) => (typeof value === "string" ? value.trim().slice(0, max) : "");
const pick = (options: readonly { value: string }[], value: unknown) => options.find((o) => o.value === value)?.value;

/** What they told us about themselves. Only what was answered, so an older answer stays. */
export function aboutVolunteer(input: Record<string, unknown>) {
  const skills = SKILLS.map((s) => s.value).filter((s) => Array.isArray(input.skills) && input.skills.includes(s));
  const occupation = pick(OCCUPATIONS, input.occupation);
  const answers = {
    age: pick(AGES, input.age),
    occupation,
    gender: pick(GENDERS, input.gender),
    hours: pick(HOURS, input.hours),
    city: text(input.city, 60) || undefined,
    skillsNote: text(input.skillsNote, 300) || undefined,
    skills: skills.length > 0 ? skills : undefined,
    // Goes with the occupation: a student's old studies don't follow them to work.
    job: occupation ? text(input.job, 80) || null : undefined,
  };
  return Object.fromEntries(Object.entries(answers).filter(([, v]) => v !== undefined)) as Partial<{
    age: string; occupation: string; gender: string; hours: string; city: string; skillsNote: string; skills: string[]; job: string | null;
  }>;
}

/**
 * Save an offer. One person keeps one row: offering again adds to it and puts
 * them back on the waiting list.
 */
export async function saveVolunteer(
  db: PrismaClient,
  person: { name: unknown; phone: unknown; userId?: string; otherPhone?: string | null },
  input: { ways?: unknown; note?: unknown; [k: string]: unknown },
): Promise<"ok" | "name" | "phone" | "empty"> {
  const name = typeof person.name === "string" ? person.name.trim().slice(0, 80) : "";
  const phone = typeof person.phone === "string" ? normalizePhone(person.phone) : "";
  const asked = Array.isArray(input.ways) ? input.ways : [];
  const ways = WAYS.map((w) => w.value).filter((w) => asked.includes(w));
  const note = typeof input.note === "string" ? input.note.trim().slice(0, MAX_NOTE) : "";
  if (name.length < 2) return "name";
  if (!isValidPhone(phone)) return "phone";
  if (ways.length === 0 && !note) return "empty";

  // Kept only with an account: a stranger can't describe someone by their number.
  const about = person.userId ? aboutVolunteer(input) : {};

  const before = await db.volunteer.findFirst({ where: { phone }, orderBy: { askedAt: "desc" } });
  if (!before) {
    await db.volunteer.create({ data: { name, phone, ways, note: note || null, userId: person.userId ?? null, otherPhone: person.otherPhone ?? null, ...about } });
    return "ok";
  }
  // Sent twice by a shaky connection: the same words aren't added again.
  const old = before.note ?? "";
  await db.volunteer.update({
    where: { id: before.id },
    data: {
      ways: [...new Set([...before.ways, ...ways])],
      note: (note && !old.includes(note) ? [old, note].filter(Boolean).join("\n") : old).slice(-3 * MAX_NOTE) || null,
      ...about,
      askedAt: before.status === "new" ? before.askedAt : new Date(),
      // Someone already helping stays so.
      status: before.status === "active" ? "active" : "new",
      // Only an account proves whose number it is.
      ...(person.userId ? { name, userId: person.userId, otherPhone: person.otherPhone ?? null } : {}),
    },
  });
  return "ok";
}
