import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { CheckCircle2, Clock, MessageSquareText, Trash2, UserRound } from "lucide-react";
import { Notice, PageHeader, Panel, btn, field } from "@/components/app-ui/kit";
import { cairoDate, personName, protectionOf } from "@/components/dashboard/safety";
import { PageFrame } from "@/components/dashboard/frames";
import { getCurrentUser } from "@/lib/auth";
import { getDb } from "@/lib/prisma";
import { MAX_TEXT, REASONS } from "@/lib/review-reasons";
import { cancelReviews, createReview, getReviews, type ReviewState } from "@/lib/reviews";

/*
  Public account-deletion page — the "web link" Google Play asks for in the
  Data safety form, and the place the site points to. Works for anyone: signed
  out, it explains the process and asks them to sign in first.
*/

export const metadata: Metadata = {
  alternates: { canonical: "/account/delete" },
  title: "حذف الحساب",
  description: "كيف تحذف حسابك في وقاية وكل بياناتك.",
};

const WHAT_IS_DELETED = [
  "حسابك: الاسم ورقم الهاتف وكلمة المرور.",
  "ملفات الحماية وإعداداتها، وسجل المواقع المحفوظ لدى مزوّد الحماية.",
  "الأجهزة المسجّلة وحالتها وأيام الحماية، والأشخاص الذين أضفتهم.",
  "رسائلك لنا، وطلبات المساعدة والتطوع.",
];

const PATH = "/account/delete";

async function requireUser() {
  const user = await getCurrentUser();
  if (!user) redirect(`/login?next=${PATH}`);
  return user;
}

async function requestAction(form: FormData) {
  "use server";
  const user = await requireUser();
  const db = getDb();
  if (!db) redirect(`${PATH}?error=failed`);
  const result = await createReview(db, user.id, {
    kind: "delete",
    reason: form.get("reason"),
    details: form.get("details"),
    wantsHelp: form.get("help") === "on",
    auto: true,
  }).catch(() => ({ ok: false as const, reason: "failed" }));
  if (!result.ok) redirect(`${PATH}?error=${result.reason}`);
  revalidatePath(PATH);
  redirect(PATH);
}

async function cancelAction() {
  "use server";
  const user = await requireUser();
  const db = getDb();
  if (db) await cancelReviews(db, user.id, "delete");
  revalidatePath(PATH);
}

const ERRORS: Record<string, string> = {
  details: "تعذّر إرسال الطلب. حاول مرة أخرى.",
  invalid: "تعذّر إرسال الطلب. حاول مرة أخرى.",
  failed: "تعذّر إرسال الطلب. حاول مرة أخرى.",
};

export default async function DeleteAccountPage({
  searchParams,
}: {
  searchParams: Promise<{ [k: string]: string | string[] | undefined }>;
}) {
  const sp = await searchParams;
  const user = await getCurrentUser();
  const db = getDb();
  const state: ReviewState | null = user && db ? await getReviews(db, user.id) : null;
  const request = state?.requests.find((r) => r.kind === "delete");
  const error = typeof sp.error === "string" ? ERRORS[sp.error] : undefined;

  const protections = user && db && !state?.accountDeleted
    ? await db.assessment
        .findMany({
          where: { userId: user.id },
          orderBy: { createdAt: "desc" },
          select: { nextDnsId: true, activated: true, beneficiaryName: true, profileName: true },
        })
        .catch(() => [])
    : [];
  const names = [...new Set(protections.filter((p) => p.activated).map((p) => protectionOf(personName(p))))];
  const ids = protections.flatMap((p) => p.nextDnsId ?? []);

  // Once the account is gone its menu leads nowhere, so the public frame takes over.
  const member = state?.accountDeleted ? null : user;

  return (
    <PageFrame user={member}>
      <div className="mx-auto max-w-3xl">
        <PageHeader
          title="حذف الحساب"
          desc="اطلب حذف حسابك وكل بياناته من هنا، أو من التطبيق: الإعدادات ← «حذف الحساب»."
          back={member ? { href: "/dashboard/account", label: "حسابي" } : undefined}
        />
        <div className="space-y-5 sm:space-y-6">
          {state?.accountDeleted ? (
            <Notice tone="good" icon={CheckCircle2} title="تم حذف حسابك وكل بياناتك">
              نسأل الله أن يحفظك ويحفظ أهلك.
            </Notice>
          ) : request?.status === "pending" ? (
            <Notice
              tone="wait"
              icon={Clock}
              title={request.eraseAtMs ? `يُحذف حسابك يوم ${cairoDate(request.eraseAtMs)}` : "وصلنا طلبك"}
              action={
                <form action={cancelAction}>
                  <button className={btn("outline")}>إلغاء الطلب والإبقاء على حسابي</button>
                </form>
              }
            >
              {request.eraseAtMs
                ? "يتم الحذف وحده، ولا تحتاج إلى فعل شيء. حتى ذلك اليوم حسابك وحمايتك كما هما، ويمكنك إلغاء الطلب."
                : "أُرسل من إصدار قديم من التطبيق، وننفّذه بأنفسنا. ليُحذف حسابك وحده بعد ٣ أيام، ألغِ هذا الطلب ثم أرسله من هنا."}
              {request.reply && (
                <span className="mt-3 block whitespace-pre-wrap break-words">
                  <strong className="block">رد فريق وقاية</strong>
                  {request.reply}
                </span>
              )}
            </Notice>
          ) : null}

          <Panel title="ما الذي يُحذف">
            <ul className="list-disc space-y-1.5 ps-5 leading-7 text-ink-700 marker:text-ink-400">
              {WHAT_IS_DELETED.map((x) => (
                <li key={x}>{x}</li>
              ))}
            </ul>
            <h2 className="mt-6 text-lg font-extrabold text-brand-800">كيف يتم الحذف</h2>
            <p className="mt-1.5 leading-7 text-ink-700">
              تطلب الحذف من هنا أو من التطبيق، فيتم وحده بعد ٣ أيام بدون انتظار موافقة منا، ويمكنك إلغاء الطلب خلالها.
              بعدها يُحذف كل شيء نهائيًا ولا يمكن استرجاعه، وتتوقف الحماية على الأجهزة ويمكنك حذف التطبيق. لو أضفت «DNS خاص» على جهاز آخر، احذفه منه.
            </p>
            {names.length > 0 && (
              <>
                <p className="mt-4 font-bold text-brand-800">الحمايات التي ستتوقف:</p>
                <ul className="mt-1.5 list-disc space-y-1 ps-5 leading-7 text-ink-700 marker:text-ink-400">
                  {names.map((n) => (
                    <li key={n}>
                      <bdi>{n}</bdi>
                    </li>
                  ))}
                </ul>
              </>
            )}
          </Panel>

          {!user ? (
            <Notice
              icon={UserRound}
              title="سجّل الدخول أولًا"
              action={
                <Link href={`/login?next=${PATH}`} className={btn("primary")}>
                  تسجيل الدخول
                </Link>
              }
            >
              برقم هاتفك وكلمة المرور، لنعرف أي حساب نحذف.
            </Notice>
          ) : state?.accountDeleted || request?.status === "pending" ? null : (
            <Panel>
              <form action={requestAction}>
                {request?.status === "declined" && (
                  <div className="mb-6">
                    <Notice tone="quiet" icon={MessageSquareText} title="لم نوافق على طلبك السابق">
                      {request.reply && <span className="whitespace-pre-wrap">{request.reply}</span>}
                    </Notice>
                  </div>
                )}
                {ids.length > 0 && (
                  <p className="mb-6 rounded-xl bg-brand-50 px-4 py-3 leading-7 text-ink-700">
                    تريد فتح تطبيق أو موقع واحد فقط؟ لا تحتاج إلى حذف حسابك.{" "}
                    <Link
                      href={ids.length === 1 ? `/dashboard/profiles/${ids[0]}/settings#apps` : "/dashboard"}
                      className="font-bold text-brand-600 underline underline-offset-4 hover:text-brand-800"
                    >
                      {ids.length === 1 ? "غيّر ما تحجبه من الإعدادات" : "اختر الحماية وغيّر إعداداتها"}
                    </Link>
                  </p>
                )}
                <fieldset>
                  <legend className="text-lg font-extrabold text-brand-800">لماذا تريد حذف حساب {user.name}؟ (اختياري)</legend>
                  <div className="mt-3 space-y-2">
                    {Object.entries(REASONS.delete).map(([key, label]) => (
                      <label
                        key={key}
                        className="flex min-h-12 cursor-pointer items-center gap-3 rounded-xl border border-ink-300! px-4 py-2 font-bold text-ink-700 transition-colors has-checked:border-brand-500! has-checked:bg-brand-50 has-checked:text-brand-800"
                      >
                        <input type="radio" name="reason" value={key} className="size-5 shrink-0 accent-brand-500" />
                        {label}
                      </label>
                    ))}
                  </div>
                </fieldset>
                <label htmlFor="details" className="mt-6 block font-bold text-brand-800">
                  احكِ لنا أكثر (اختياري)
                </label>
                <textarea id="details" name="details" rows={3} maxLength={MAX_TEXT} className={`${field} mt-1.5 block py-3 leading-7`} />
                <label className="mt-3 flex min-h-11 cursor-pointer items-center gap-3 font-bold text-ink-700">
                  <input type="checkbox" name="help" className="size-5 shrink-0 accent-brand-500" />
                  تواصلوا معي على رقمي لمساعدتي
                </label>
                {error && (
                  <p role="alert" className="mt-4 rounded-xl bg-red-50 px-4 py-3 font-bold leading-7 text-red-700">
                    {error}
                  </p>
                )}
                <button className={btn("danger", "mt-5 min-h-12 w-full sm:w-auto")}>
                  <Trash2 className="size-5" /> احذف حسابي بعد ٣ أيام
                </button>
              </form>
            </Panel>
          )}
        </div>
      </div>
    </PageFrame>
  );
}
