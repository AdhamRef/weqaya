/** Offers to volunteer. SERVER ONLY, and auth-free: callers check who is asking first. */
import type { PrismaClient } from "@prisma/client";
import { isValidPhone, normalizePhone } from "@/lib/phone";
import { MAX_NOTE, WAYS } from "@/lib/volunteer-ways";

/**
 * Save an offer. One person keeps one row: offering again adds to it and puts
 * them back on the waiting list.
 */
export async function saveVolunteer(
  db: PrismaClient,
  person: { name: unknown; phone: unknown; userId?: string; otherPhone?: string | null },
  input: { ways?: unknown; note?: unknown },
): Promise<"ok" | "name" | "phone" | "empty"> {
  const name = typeof person.name === "string" ? person.name.trim().slice(0, 80) : "";
  const phone = typeof person.phone === "string" ? normalizePhone(person.phone) : "";
  const asked = Array.isArray(input.ways) ? input.ways : [];
  const ways = WAYS.map((w) => w.value).filter((w) => asked.includes(w));
  const note = typeof input.note === "string" ? input.note.trim().slice(0, MAX_NOTE) : "";
  if (name.length < 2) return "name";
  if (!isValidPhone(phone)) return "phone";
  if (ways.length === 0 && !note) return "empty";

  const before = await db.volunteer.findFirst({ where: { phone }, orderBy: { askedAt: "desc" } });
  if (!before) {
    await db.volunteer.create({ data: { name, phone, ways, note: note || null, userId: person.userId ?? null, otherPhone: person.otherPhone ?? null } });
    return "ok";
  }
  // Sent twice by a shaky connection: the same words aren't added again.
  const old = before.note ?? "";
  await db.volunteer.update({
    where: { id: before.id },
    data: {
      ways: [...new Set([...before.ways, ...ways])],
      note: (note && !old.includes(note) ? [old, note].filter(Boolean).join("\n") : old).slice(-3 * MAX_NOTE) || null,
      askedAt: before.status === "new" ? before.askedAt : new Date(),
      // Someone already helping stays so.
      status: before.status === "active" ? "active" : "new",
      // Only an account proves whose number it is.
      ...(person.userId ? { name, userId: person.userId, otherPhone: person.otherPhone ?? null } : {}),
    },
  });
  return "ok";
}
