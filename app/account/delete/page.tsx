import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { ShieldAlert, Clock, Trash2, CheckCircle2 } from "lucide-react";
import { getCurrentUser, endSession } from "@/lib/auth";
import {
  getDeletionStatus,
  requestDeletion,
  cancelDeletion,
  finishDeletion,
} from "@/lib/account-deletion";

/*
  Public account-deletion page — the "web link" Google Play asks for in the
  Data safety form, and the place the app and dashboard point to. Works for
  anyone: signed out, it explains the process and asks them to sign in first.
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

function formatDate(iso: string): string {
  return new Intl.DateTimeFormat("ar-EG", {
    dateStyle: "full",
    timeStyle: "short",
  }).format(new Date(iso));
}

async function requestAction() {
  "use server";
  const user = await getCurrentUser();
  if (!user) redirect("/login?next=/account/delete");
  await requestDeletion(user.id);
  revalidatePath("/account/delete");
}

async function cancelAction() {
  "use server";
  const user = await getCurrentUser();
  if (!user) redirect("/login?next=/account/delete");
  await cancelDeletion(user.id);
  revalidatePath("/account/delete");
}

async function finishAction() {
  "use server";
  const user = await getCurrentUser();
  if (!user) redirect("/login?next=/account/delete");
  if (await finishDeletion(user.id)) {
    await endSession();
    redirect("/account/delete?done=1");
  }
  revalidatePath("/account/delete");
}

export default async function DeleteAccountPage({
  searchParams,
}: {
  searchParams: Promise<{ [k: string]: string | string[] | undefined }>;
}) {
  const sp = await searchParams;
  const user = await getCurrentUser();
  const status = user ? await getDeletionStatus(user.id) : null;

  return (
    <main className="mx-auto max-w-2xl px-5 py-14">
      <h1 className="text-3xl font-extrabold text-slate-900">حذف الحساب</h1>
      <p className="mt-3 leading-8 text-slate-600">
        يمكنك حذف حسابك في وقاية وكل البيانات المرتبطة به، من هنا أو من داخل
        التطبيق: الإعدادات ← «حذف الحساب».
      </p>

      {sp.done ? (
        <div className="mt-8 flex items-start gap-3 rounded-3xl border border-emerald-200 bg-emerald-50 p-6">
          <CheckCircle2 className="mt-0.5 size-6 shrink-0 text-emerald-600" />
          <p className="font-bold text-emerald-900">
            تم حذف حسابك وكل بياناتك. نسأل الله أن يحفظك ويحفظ أهلك.
          </p>
        </div>
      ) : null}

      <section className="mt-8 rounded-3xl border border-slate-200 bg-white p-6">
        <h2 className="text-lg font-extrabold text-slate-900">ما الذي يُحذف</h2>
        <ul className="mt-3 list-disc space-y-2 pe-5 leading-7 text-slate-700">
          {WHAT_IS_DELETED.map((x) => (
            <li key={x}>{x}</li>
          ))}
        </ul>
        <h2 className="mt-6 text-lg font-extrabold text-slate-900">متى يتم الحذف</h2>
        <p className="mt-2 leading-7 text-slate-700">
          بعد ٣ أيام من الطلب — نفس مدة إيقاف الحماية في التطبيق، حتى لا يكون
          الحذف طريقًا مختصرًا لإيقافها في لحظة ضعف. يمكنك إلغاء الطلب في أي
          وقت خلال هذه المدة. بعدها يُحذف كل شيء نهائيًا ولا يمكن استرجاعه.
        </p>
        <p className="mt-2 leading-7 text-slate-700">
          تتوقف الحماية على أجهزتك بعد الحذف، فاحذف التطبيق وأي إعداد «DNS خاص»
          أضفته بعدها.
        </p>
      </section>

      {!user ? (
        <div className="mt-8 rounded-3xl border border-slate-200 bg-slate-50 p-6">
          <p className="leading-7 text-slate-700">
            سجّل الدخول برقم هاتفك وكلمة المرور لتطلب حذف حسابك.
          </p>
          <Link
            href="/login?next=/account/delete"
            className="mt-4 inline-flex rounded-2xl bg-slate-900 px-6 py-3 font-bold text-white"
          >
            تسجيل الدخول
          </Link>
        </div>
      ) : status ? (
        <div className="mt-8 rounded-3xl border border-amber-200 bg-amber-50 p-6">
          <div className="flex items-start gap-3">
            <Clock className="mt-0.5 size-6 shrink-0 text-amber-600" />
            <div>
              <p className="font-extrabold text-amber-900">
                {status.due ? "انتهت المدة. يمكنك إتمام الحذف الآن." : "طلب الحذف قيد الانتظار"}
              </p>
              <p className="mt-1 text-amber-800">
                موعد الحذف: {formatDate(status.dueAt)}
              </p>
            </div>
          </div>
          <div className="mt-5 flex flex-wrap gap-3">
            <form action={cancelAction}>
              <button className="rounded-2xl bg-white px-6 py-3 font-bold text-slate-900 ring-1 ring-slate-300">
                إلغاء الطلب والإبقاء على حسابي
              </button>
            </form>
            {status.due ? (
              <form action={finishAction}>
                <button className="inline-flex items-center gap-2 rounded-2xl bg-red-600 px-6 py-3 font-bold text-white">
                  <Trash2 className="size-5" /> احذف حسابي نهائيًا الآن
                </button>
              </form>
            ) : null}
          </div>
        </div>
      ) : (
        <div className="mt-8 rounded-3xl border border-red-200 bg-red-50 p-6">
          <div className="flex items-start gap-3">
            <ShieldAlert className="mt-0.5 size-6 shrink-0 text-red-600" />
            <p className="leading-7 text-red-900">
              أنت مسجّل باسم <b>{user.name}</b>. بعد الطلب تبدأ مدة ٣ أيام، ثم يُحذف
              حسابك تلقائيًا.
            </p>
          </div>
          <form action={requestAction} className="mt-5">
            <button className="inline-flex items-center gap-2 rounded-2xl bg-red-600 px-6 py-3 font-bold text-white">
              <Trash2 className="size-5" /> اطلب حذف حسابي
            </button>
          </form>
        </div>
      )}
    </main>
  );
}
