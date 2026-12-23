import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { CheckCircle2, Clock, MessageSquareText, Trash2 } from "lucide-react";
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
  "الأجهزة المسجّلة وحالتها، والأشخاص الذين أضفتهم، وطلبات المساعدة.",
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
  details: "اكتب السبب في الخانة من فضلك.",
  invalid: "اختر سببًا من القائمة.",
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

  return (
    <main className="mx-auto max-w-2xl px-5 py-14">
      <h1 className="text-3xl font-extrabold text-brand-800">حذف الحساب</h1>
      <p className="mt-3 leading-8 text-ink-600">
        يمكنك طلب حذف حسابك وكل بياناته من هنا، أو من التطبيق: الإعدادات ← «حذف الحساب».
      </p>

      <section className="mt-8 rounded-3xl border border-border bg-white p-6">
        <h2 className="text-lg font-extrabold text-brand-800">ما الذي يُحذف</h2>
        <ul className="mt-3 list-disc space-y-2 ps-5 leading-7 text-ink-700">
          {WHAT_IS_DELETED.map((x) => (
            <li key={x}>{x}</li>
          ))}
        </ul>
        <h2 className="mt-6 text-lg font-extrabold text-brand-800">كيف يتم الحذف</h2>
        <p className="mt-2 leading-7 text-ink-700">
          تكتب السبب، ونراجع طلبك بأنفسنا. بعد الموافقة يُحذف كل شيء نهائيًا ولا يمكن استرجاعه، وتتوقف الحماية على
          أجهزتك ويمكنك حذف التطبيق. لو أضفت «DNS خاص» على جهاز آخر، احذفه منه.
        </p>
      </section>

      {!user ? (
        <div className="mt-8 rounded-3xl border border-border bg-surface-muted p-6">
          <p className="leading-7 text-ink-700">سجّل الدخول برقم هاتفك وكلمة المرور لتطلب حذف حسابك.</p>
          <Link
            href={`/login?next=${PATH}`}
            className="mt-4 inline-flex min-h-11 items-center rounded-full bg-brand-500 px-6 font-bold text-white hover:bg-brand-600"
          >
            تسجيل الدخول
          </Link>
        </div>
      ) : state?.accountDeleted ? (
        <div className="mt-8 flex items-start gap-3 rounded-3xl border border-mint-200 bg-mint-50 p-6">
          <CheckCircle2 className="mt-0.5 size-6 shrink-0 text-mint-700" />
          <p className="font-bold leading-7 text-mint-700">
            تم حذف حسابك وكل بياناتك. نسأل الله أن يحفظك ويحفظ أهلك.
          </p>
        </div>
      ) : request?.status === "pending" ? (
        <div className="mt-8 rounded-3xl border border-amber-200 bg-amber-50 p-6">
          <div className="flex items-start gap-3">
            <Clock className="mt-0.5 size-6 shrink-0 text-amber-700" />
            <div>
              <p className="font-extrabold text-brand-800">طلبك وصلنا، ونراجعه الآن</p>
              <p className="mt-1 leading-7 text-ink-700">حسابك وحمايتك كما هما حتى نرد عليك.</p>
            </div>
          </div>
          <Reply text={request.reply} />
          <form action={cancelAction} className="mt-5">
            <button className="min-h-11 rounded-full border-2 border-border bg-white px-6 font-bold text-ink-700 hover:border-brand-200">
              إلغاء الطلب والإبقاء على حسابي
            </button>
          </form>
        </div>
      ) : (
        <form action={requestAction} className="mt-8 rounded-3xl border border-border bg-white p-6">
          {request?.status === "declined" && (
            <div className="mb-6 rounded-2xl bg-surface-muted p-4">
              <p className="font-extrabold text-brand-800">لم نوافق على طلبك السابق</p>
              <Reply text={request.reply} />
            </div>
          )}
          <fieldset>
            <legend className="text-lg font-extrabold text-brand-800">لماذا تريد حذف حساب {user.name}؟</legend>
            <div className="mt-3 space-y-2">
              {Object.entries(REASONS.delete).map(([key, label]) => (
                <label
                  key={key}
                  className="flex min-h-12 cursor-pointer items-center gap-3 rounded-2xl border-2 border-border px-4 font-bold text-ink-700 has-checked:border-brand-500 has-checked:bg-brand-50"
                >
                  <input type="radio" name="reason" value={key} required className="size-5 accent-brand-500" />
                  {label}
                </label>
              ))}
            </div>
          </fieldset>
          <label htmlFor="details" className="mt-5 block font-bold text-ink-700">
            احكِ لنا أكثر
          </label>
          <textarea
            id="details"
            name="details"
            rows={3}
            maxLength={MAX_TEXT}
            className="mt-1.5 w-full rounded-2xl border-2 border-border px-4 py-3 leading-7 outline-none focus:border-teal-400"
          />
          <label className="mt-3 flex min-h-11 cursor-pointer items-center gap-3 font-bold text-ink-700">
            <input type="checkbox" name="help" className="size-5 accent-brand-500" />
            تواصلوا معي على رقمي لمساعدتي
          </label>
          {error && (
            <p role="alert" className="mt-4 rounded-2xl bg-red-50 px-4 py-3 font-bold text-red-700">
              {error}
            </p>
          )}
          <button className="mt-5 inline-flex min-h-12 items-center gap-2 rounded-full bg-red-600 px-6 font-bold text-white hover:bg-red-700">
            <Trash2 className="size-5" /> أرسل طلب الحذف
          </button>
        </form>
      )}
    </main>
  );
}

function Reply({ text }: { text: string }) {
  if (!text) return null;
  return (
    <div className="mt-4 flex items-start gap-2.5 rounded-2xl bg-white p-4">
      <MessageSquareText className="mt-1 size-5 shrink-0 text-teal-600" />
      <div>
        <p className="text-sm font-bold text-ink-500">رد فريق وقاية</p>
        <p className="whitespace-pre-wrap leading-7 text-ink-700">{text}</p>
      </div>
    </div>
  );
}
