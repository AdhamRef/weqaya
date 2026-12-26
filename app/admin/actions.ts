"use server";

import { passOnLocks } from "@/lib/block-locks";
import { revalidatePath } from "next/cache";
import { getCurrentUser } from "@/lib/auth";
import { getDb } from "@/lib/prisma";
import { nextdns, profileExists } from "@/lib/nextdns-api";
import { decideReview, eraseNow, releasePhone } from "@/lib/reviews";
import { closeThread, replyToThread } from "@/lib/messages";

/**
 * Admin-only server actions: deleting NextDNS protection profiles (single +
 * bulk) and managing user permissions. Every action re-verifies the caller is
 * an admin — the layout gate is convenience, this is the real enforcement.
 */

async function assertAdmin() {
  const user = await getCurrentUser();
  if (!user || user.role !== "admin") throw new Error("unauthorized");
  return user;
}

/**
 * Delete one protection profile everywhere: remove it from NextDNS first (so we
 * never orphan a still-enforcing/billing profile), then drop the assessment
 * records that represent it. If the NextDNS delete fails but the profile is
 * already gone, we treat it as success and clean up our side.
 */
async function deleteOne(nextDnsId: string): Promise<boolean> {
  const res = await nextdns("DELETE", `/profiles/${nextDnsId}`);
  if (!res.ok && (await profileExists(nextDnsId))) return false;

  const db = getDb();
  if (db) {
    try {
      await passOnLocks(nextDnsId);
      await db.blockRequest.deleteMany({ where: { nextDnsId } });
      await db.assessment.deleteMany({ where: { nextDnsId } });
      await db.protectedDays.deleteMany({ where: { nextDnsId } });
      await db.homeChecklist.deleteMany({ where: { nextDnsId } });
    } catch {
      return false;
    }
  }
  return true;
}

export async function deleteProfile(
  nextDnsId: unknown,
): Promise<{ ok: boolean; error?: string }> {
  await assertAdmin();
  if (typeof nextDnsId !== "string" || !nextDnsId)
    return { ok: false, error: "معرّف الملف غير صالح." };

  const ok = await deleteOne(nextDnsId);
  if (ok) {
    revalidatePath("/admin/profiles");
    revalidatePath("/admin/users");
  }
  return ok
    ? { ok: true }
    : { ok: false, error: "تعذّر حذف الملف من NextDNS. حاول مرة أخرى." };
}

export async function deleteProfiles(
  ids: unknown,
): Promise<{ ok: boolean; deleted: number; failed: number }> {
  await assertAdmin();
  const list = Array.isArray(ids)
    ? [...new Set(ids.filter((x): x is string => typeof x === "string" && !!x))]
    : [];
  if (list.length === 0) return { ok: false, deleted: 0, failed: 0 };

  const results = await Promise.all(list.map((id) => deleteOne(id)));
  const deleted = results.filter(Boolean).length;
  const failed = results.length - deleted;

  revalidatePath("/admin/profiles");
  revalidatePath("/admin/users");
  return { ok: deleted > 0, deleted, failed };
}

/** Grant or revoke admin rights for a user. Can't demote yourself (lockout guard). */
export async function setUserRole(
  userId: unknown,
  role: unknown,
): Promise<{ ok: boolean; error?: string }> {
  const me = await assertAdmin();
  if (typeof userId !== "string" || (role !== "admin" && role !== "user"))
    return { ok: false, error: "طلب غير صالح." };
  if (userId === me.id && role !== "admin")
    return { ok: false, error: "لا يمكنك إزالة صلاحياتك عن نفسك." };

  const db = getDb();
  if (!db) return { ok: false, error: "قاعدة البيانات غير متاحة." };
  try {
    await db.user.update({ where: { id: userId }, data: { role } });
  } catch {
    return { ok: false, error: "تعذّر تحديث الصلاحية." };
  }
  revalidatePath("/admin/users");
  revalidatePath(`/admin/users/${userId}`);
  return { ok: true };
}

/** Approve, decline or answer a request to stop protection or delete an account. */
export async function answerReview(
  id: unknown,
  decision: unknown,
  options: { reply?: unknown; allowUninstall?: unknown } = {},
): Promise<{ ok: boolean; error?: string }> {
  await assertAdmin();
  if (typeof id !== "string" || !/^[a-f0-9]{24}$/i.test(id)) return { ok: false, error: "طلب غير صالح." };
  if (decision !== "approve" && decision !== "decline" && decision !== "message")
    return { ok: false, error: "طلب غير صالح." };
  const db = getDb();
  if (!db) return { ok: false, error: "قاعدة البيانات غير متاحة." };

  try {
    const result = await decideReview(db, id, decision, options ?? {});
    revalidatePath("/admin", "layout");
    if (result.ok) return { ok: true };
    return {
      ok: false,
      error: {
        invalid: "اكتب رسالة لصاحب الطلب أولًا.",
        gone: "هذا الطلب لم يعد مفتوحًا. ربما ألغاه صاحبه.",
        erase: "تعذّر حذف ملف الحماية من NextDNS، فلم يُحذف الحساب. حاول مرة أخرى.",
      }[result.reason],
    };
  } catch (err) {
    console.error("review decision failed:", err);
    return { ok: false, error: "تعذّر تنفيذ القرار. حاول مرة أخرى." };
  }
}

/** Stop protection on one phone and let the app be removed, without a request from it. */
export async function releaseDevice(id: unknown): Promise<{ ok: boolean; error?: string }> {
  await assertAdmin();
  if (typeof id !== "string" || !/^[a-f0-9]{24}$/i.test(id)) return { ok: false, error: "طلب غير صالح." };
  const db = getDb();
  if (!db) return { ok: false, error: "قاعدة البيانات غير متاحة." };
  try {
    const phone = await db.device.findUnique({ where: { id }, select: { ownerId: true, deviceId: true } });
    if (!phone) return { ok: false, error: "هذا الموبايل لم يعد مسجلًا. حدّث الصفحة." };
    await releasePhone(db, phone.ownerId, phone.deviceId);
    revalidatePath("/admin", "layout");
    return { ok: true };
  } catch (err) {
    console.error("phone release failed:", err);
    return { ok: false, error: "تعذّر إيقاف الحماية. حاول مرة أخرى." };
  }
}

/** Delete someone's account now. Never an admin's: take the role away first. */
export async function deleteAccount(userId: unknown): Promise<{ ok: boolean; error?: string }> {
  const me = await assertAdmin();
  if (typeof userId !== "string" || !/^[a-f0-9]{24}$/i.test(userId)) return { ok: false, error: "طلب غير صالح." };
  const db = getDb();
  if (!db) return { ok: false, error: "قاعدة البيانات غير متاحة." };
  try {
    const user = await db.user.findUnique({ where: { id: userId }, select: { role: true } });
    if (!user) return { ok: false, error: "هذا الحساب محذوف بالفعل." };
    if (userId === me.id || user.role === "admin")
      return { ok: false, error: "لا يمكن حذف حساب مدير. أزل صلاحية الإدارة عنه أولًا." };
    const done = await eraseNow(db, userId);
    // Not this person's own page: it is gone, and we are leaving it.
    for (const path of ["/admin", "/admin/users", "/admin/reviews", "/admin/profiles", "/admin/followup", "/admin/devices"])
      revalidatePath(path);
    return done
      ? { ok: true }
      : { ok: false, error: "لم يكتمل الحذف لأن NextDNS لم يستجب. سنعيد المحاولة تلقائيًا، ويمكنك المحاولة الآن." };
  } catch (err) {
    console.error("account deletion failed:", err);
    return { ok: false, error: "لم يكتمل الحذف. حدّث الصفحة وحاول مرة أخرى." };
  }
}

/** Answer a message from the app, or (with no text) take it off the waiting list. */
export async function answerMessage(
  id: unknown,
  text: unknown,
  seenLastAtMs: unknown,
): Promise<{ ok: boolean; newer?: boolean; error?: string }> {
  await assertAdmin();
  if (typeof id !== "string" || !/^[a-f0-9]{24}$/i.test(id) || !Number.isSafeInteger(seenLastAtMs))
    return { ok: false, error: "طلب غير صالح." };
  const db = getDb();
  if (!db) return { ok: false, error: "قاعدة البيانات غير متاحة." };
  const seen = new Date(seenLastAtMs as number);
  try {
    if (text === null) {
      const closed = await closeThread(db, id, seen);
      revalidatePath("/admin", "layout");
      return closed ? { ok: true } : { ok: false, error: "وصلت رسالة جديدة. اقرأها أولًا." };
    }
    const result = await replyToThread(db, id, text, seen);
    revalidatePath("/admin", "layout");
    if (result === "empty") return { ok: false, error: "اكتب ردك أولًا." };
    if (result === "gone") return { ok: false, error: "حُذف حساب صاحب الرسالة." };
    return { ok: true, newer: result === "newer" };
  } catch (err) {
    console.error("message reply failed:", err);
    return { ok: false, error: "تعذّر إرسال الرد. حاول مرة أخرى." };
  }
}
