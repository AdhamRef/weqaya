/**
 * Someone changing their own name, number or password. SERVER ONLY, and auth-free:
 * callers check who is asking first.
 *
 * The number is what they sign in with and where the team reaches the responsible
 * person, so changing it, like the password, takes the current password: a child
 * holding the phone can't put their own number in a parent's place. The old number
 * stays on the user's page in the dashboard.
 */
import { Prisma, type PrismaClient } from "@prisma/client";
import { hashPassword, verifyPassword } from "@/lib/auth";
import { isValidPhone, normalizePhone } from "@/lib/phone";

export type AccountError = "invalid_name" | "invalid_phone" | "weak_password" | "wrong_password" | "phone_taken" | "gone";
export type AccountUpdate = { ok: true; user: { id: string; name: string; phone: string } } | { ok: false; error: AccountError };

export async function updateAccount(
  db: PrismaClient,
  id: string,
  input: { name?: unknown; phone?: unknown; password?: unknown; currentPassword?: unknown },
): Promise<AccountUpdate> {
  const no = (error: AccountError): AccountUpdate => ({ ok: false, error });
  const user = await db.user.findUnique({ where: { id } });
  if (!user) return no("gone");

  const name = typeof input.name === "string" ? input.name.trim().slice(0, 80) : user.name;
  const phone = typeof input.phone === "string" && input.phone !== user.phone ? normalizePhone(input.phone) : user.phone;
  const password = typeof input.password === "string" ? input.password : "";
  const moved = phone !== user.phone;

  if (name.length < 2) return no("invalid_name");
  if (moved && !isValidPhone(phone)) return no("invalid_phone");
  if (password && password.length < 8) return no("weak_password");
  if ((moved || password) && !verifyPassword(String(input.currentPassword ?? ""), user.passwordHash)) return no("wrong_password");
  if (moved && (await db.user.findUnique({ where: { phone }, select: { id: true } }))) return no("phone_taken");

  try {
    await db.user.update({
      where: { id },
      data: {
        name,
        ...(moved ? { phone, oldPhones: { push: user.phone }, phoneChangedAt: new Date() } : {}),
        ...(password ? { passwordHash: hashPassword(password) } : {}),
      },
    });
  } catch (err) {
    // Two people taking the same number at once: the unique index decides.
    if (err instanceof Prisma.PrismaClientKnownRequestError && err.code === "P2002") return no("phone_taken");
    throw err;
  }

  if (moved) {
    // What is filed under the number follows it, so it is still theirs, and is erased with
    // the account. A number they gave us before for contact is older news than this one.
    await db.guidedRequest.updateMany({ where: { phone: user.phone }, data: { phone } });
    await db.volunteer.updateMany({ where: { OR: [{ userId: id }, { phone: user.phone }] }, data: { phone, otherPhone: null } });
    await db.reviewRequest.updateMany({ where: { userId: id }, data: { phone: null } });
  }
  return { ok: true, user: { id, name, phone } };
}
