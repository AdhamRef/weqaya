"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Check,
  CheckCheck,
  Clock,
  Headset,
  Loader2,
  MessageCircle,
  MessageSquareText,
  PauseCircle,
  Smartphone,
  Trash2,
  X,
} from "lucide-react";
import { answerReview } from "@/app/admin/actions";
import { toast } from "@/components/ui/toast";
import { cn } from "@/lib/utils";
import { digitsOnly } from "@/lib/phone";
import { MAX_TEXT } from "@/lib/review-reasons";
import type { AdminReview } from "@/lib/admin-reviews";

/** Dates arrive already worded, so server and browser always agree. */
export interface ReviewRow extends AdminReview {
  waited: string;
  lastSeenLabel: string | null;
  memberSince: string | null;
}

type Panel = "approve" | "decline" | "message";

/** Starting points, not scripts: they land in the box to be edited. */
const SUGGESTIONS: Record<Panel, string[]> = {
  approve: ["تمت الموافقة. نتمنى لك التوفيق، والباب مفتوح لو أردت العودة.", "أوقفناها كما طلبت. يمكنك تشغيلها من جديد في أي وقت من التطبيق."],
  decline: [
    "طلبت منا هذه الحماية لتساعدك وقت الضعف. خذ يومًا، ولو ما زلت تحتاج الإيقاف أرسل طلبًا جديدًا.",
    "المشكلة لها حل بدون إيقاف الحماية. راسلنا وسنصلحها معك.",
  ],
  message: [
    "وصلنا طلبك. ما التطبيق أو الموقع الذي تحتاجه؟ ربما نفتحه لك بدون إيقاف الحماية.",
    "جرّب «إعادة الاتصال» من الإعدادات أولًا، وأخبرنا إن بقيت المشكلة.",
  ],
};

const DELETE_SUGGESTIONS: Record<Panel, string[]> = {
  approve: [],
  decline: [
    "نحتاج أن نتأكد أولًا أنك صاحب الحساب. راسلنا من رقمك المسجّل، ثم أرسل الطلب من جديد.",
    "هذا الحساب يحمي أجهزة أخرى في بيتك. راسلنا لننقلها أولًا، ثم نحذف الحساب.",
  ],
  message: [
    "وصلنا طلبك. هل تريد حذف الحساب كله، أم إيقاف الحماية على هذا الموبايل فقط؟",
    "قبل الحذف: لو كانت عندك مشكلة نقدر نحلّها، أخبرنا بها.",
  ],
};

const STATUS = {
  pending: { label: "ينتظر ردك", cls: "bg-amber-100 text-amber-800" },
  approved: { label: "تمت الموافقة", cls: "bg-mint-100 text-mint-700" },
  declined: { label: "مرفوض", cls: "bg-red-50 text-red-700" },
  cancelled: { label: "ألغاه صاحبه", cls: "bg-surface-muted text-ink-600" },
};

export function ReviewCard({ review: r, showUser = true }: { review: ReviewRow; showUser?: boolean }) {
  const [panel, setPanel] = useState<Panel | null>(null);
  const isDelete = r.kind === "delete";
  const open = r.status === "pending";
  const status = STATUS[r.status];

  return (
    <article className="rounded-3xl border border-border bg-white p-5 shadow-soft sm:p-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex min-w-0 items-center gap-3">
          <span
            className={cn(
              "flex size-12 shrink-0 items-center justify-center rounded-2xl",
              isDelete ? "bg-red-50 text-red-600" : "bg-amber-50 text-amber-700",
            )}
          >
            {isDelete ? <Trash2 className="size-6" /> : <PauseCircle className="size-6" />}
          </span>
          <div className="min-w-0">
            <h2 className="font-extrabold text-brand-800">{isDelete ? "حذف الحساب" : "إيقاف الحماية"}</h2>
            {showUser &&
              (r.user ? (
                <p className="flex flex-wrap items-center gap-x-2 text-sm">
                  <Link href={`/admin/users/${r.user.id}`} className="font-bold text-brand-600 hover:underline">
                    {r.user.name}
                  </Link>
                  <span className="font-latin text-ink-500" dir="ltr">
                    {r.user.phone}
                  </span>
                </p>
              ) : (
                <p className="text-sm text-ink-500">الحساب محذوف</p>
              ))}
          </div>
        </div>
        <div className="flex flex-col items-end gap-1">
          <span className={cn("rounded-full px-3 py-1 text-xs font-extrabold", status.cls)}>{status.label}</span>
          <span className="inline-flex items-center gap-1 text-xs text-ink-500">
            <Clock className="size-3.5" />
            {r.waited}
          </span>
        </div>
      </div>

      {(r.user || r.details) && (
        <div className="mt-4 rounded-2xl bg-surface-muted px-4 py-3">
          <p className="font-bold text-brand-800">{r.reason}</p>
          {r.details && <p className="mt-1 whitespace-pre-wrap break-words leading-7 text-ink-700">{r.details}</p>}
        </div>
      )}

      {(r.wantsUninstall || r.wantsHelp) && (
        <div className="mt-3 flex flex-wrap gap-2 text-xs font-bold">
          {r.wantsUninstall && (
            <span className="inline-flex items-center gap-1.5 rounded-full bg-red-50 px-3 py-1.5 text-red-700">
              <Trash2 className="size-3.5" />
              يريد حذف التطبيق أيضًا
            </span>
          )}
          {r.wantsHelp && (
            <span className="inline-flex items-center gap-1.5 rounded-full bg-teal-100 px-3 py-1.5 text-teal-700">
              <Headset className="size-3.5" />
              طلب أن نتواصل معه
            </span>
          )}
        </div>
      )}

      <ul className="mt-3 flex flex-wrap gap-x-5 gap-y-1.5 text-sm text-ink-600">
        {r.device && (
          <li className="inline-flex items-center gap-1.5">
            <Smartphone className="size-4 text-ink-400" />
            <bdi>{r.device.name}</bdi>
            {r.device.android && <span>· أندرويد {r.device.android}</span>}
          </li>
        )}
        {r.device && (
          <li className="inline-flex items-center gap-1.5">
            <span className={cn("size-2 rounded-full", r.device.live ? "bg-mint-500" : "bg-ink-300")} />
            {r.device.live ? "الحماية تعمل الآن" : `الحماية لا تعمل${r.lastSeenLabel ? ` · آخر ظهور ${r.lastSeenLabel}` : ""}`}
          </li>
        )}
        {r.memberSince && <li>عضو منذ {r.memberSince}</li>}
        {r.earlier > 0 && <li>طلبات سابقة: {r.earlier.toLocaleString("ar-EG")}</li>}
      </ul>

      {r.reply && (
        <div className="mt-4 border-s-4 border-teal-400 ps-3">
          <p className="text-xs font-bold text-ink-500">ردّك</p>
          <p className="whitespace-pre-wrap break-words leading-7 text-ink-700">{r.reply}</p>
        </div>
      )}
      <Delivery r={r} />

      {open && r.user && (
        <>
          {panel ? (
            <AnswerPanel key={panel} review={r} panel={panel} onClose={() => setPanel(null)} />
          ) : (
            <div className="mt-5 flex flex-wrap gap-2.5">
              <button type="button" onClick={() => setPanel("approve")} className={cn(BTN, "bg-brand-500 text-white hover:bg-brand-600")}>
                <Check className="size-4" />
                موافقة
              </button>
              <button type="button" onClick={() => setPanel("decline")} className={cn(BTN, OUTLINE)}>
                <X className="size-4" />
                رفض
              </button>
              <button type="button" onClick={() => setPanel("message")} className={cn(BTN, OUTLINE)}>
                <MessageSquareText className="size-4" />
                رسالة في التطبيق
              </button>
              <WhatsApp name={r.user.name} phone={r.user.phone} isDelete={isDelete} />
            </div>
          )}
        </>
      )}
    </article>
  );
}

const BTN =
  "inline-flex min-h-11 items-center justify-center gap-2 rounded-full px-5 text-sm font-bold transition-colors disabled:opacity-60";
const OUTLINE = "border-2 border-border bg-white text-ink-700 hover:border-brand-200";

function WhatsApp({ name, phone, isDelete }: { name: string; phone: string; isDelete: boolean }) {
  const text = `السلام عليكم ${name}، معك فريق وقاية بخصوص طلب ${isDelete ? "حذف حسابك" : "إيقاف الحماية"}.`;
  return (
    <a
      href={`https://wa.me/${digitsOnly(phone)}?text=${encodeURIComponent(text)}`}
      target="_blank"
      rel="noopener noreferrer"
      className={cn(BTN, "border-2 border-mint-200 bg-mint-50 text-mint-700 hover:bg-mint-100")}
    >
      <MessageCircle className="size-4" />
      واتساب
    </a>
  );
}

/** Said is not done: whether the phone has actually picked the answer up. */
function Delivery({ r }: { r: ReviewRow }) {
  if (!r.answeredAt || r.status === "cancelled") return null;
  // A deletion happens here, on the server. The phone only follows.
  if (r.kind === "delete" && r.status === "approved") {
    return <Line done>حُذف الحساب وكل بياناته.</Line>;
  }
  if (r.status !== "approved") {
    return r.delivered ? <Line done>وصل ردّك إلى التطبيق.</Line> : <Line>لم يصل ردّك إلى الموبايل بعد.</Line>;
  }
  const uninstall = r.allowUninstall ? "ويمكن حذف التطبيق" : "وحذف التطبيق ما زال مقفلًا";
  return r.delivered ? (
    <Line done>توقفت الحماية على الموبايل، {uninstall}.</Line>
  ) : (
    <Line>ستتوقف الحماية عندما يتصل الموبايل بالإنترنت.</Line>
  );
}

function Line({ done = false, children }: { done?: boolean; children: React.ReactNode }) {
  return (
    <p className={cn("mt-3 inline-flex items-center gap-1.5 text-sm font-bold", done ? "text-mint-700" : "text-amber-700")}>
      {done ? <CheckCheck className="size-4 shrink-0" /> : <Clock className="size-4 shrink-0" />}
      <span>{children}</span>
    </p>
  );
}

function AnswerPanel({ review: r, panel, onClose }: { review: ReviewRow; panel: Panel; onClose: () => void }) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [reply, setReply] = useState("");
  const [allowUninstall, setAllowUninstall] = useState(r.wantsUninstall);
  const isDelete = r.kind === "delete";
  const erasing = isDelete && panel === "approve";

  const copy = {
    approve: isDelete
      ? { title: "حذف الحساب نهائيًا؟", confirm: "احذف الحساب نهائيًا", toast: "تم حذف الحساب" }
      : { title: "إيقاف الحماية على هذا الموبايل؟", confirm: "أوقف الحماية", toast: "تمت الموافقة، وسيصل إشعار إلى الموبايل" },
    decline: { title: "رفض الطلب", confirm: "أرسل الرفض", toast: "تم الرفض، وسيصل ردّك إلى الموبايل" },
    message: { title: "رسالة تظهر في التطبيق", confirm: "أرسل الرسالة", toast: "أُرسلت الرسالة، والطلب ما زال مفتوحًا" },
  }[panel];

  function submit() {
    start(async () => {
      const res = await answerReview(r.id, panel, { reply, allowUninstall }).catch(() => ({
        ok: false,
        error: "تعذّر الاتصال. حاول مرة أخرى.",
      }));
      if (res.ok) {
        toast(copy.toast);
        onClose();
      } else {
        toast(res.error ?? "تعذّر تنفيذ القرار.", "error");
      }
      router.refresh();
    });
  }

  return (
    <div className={cn("mt-5 rounded-2xl border-2 p-4 sm:p-5", erasing ? "border-red-200 bg-red-50/50" : "border-brand-100 bg-brand-50/40")}>
      <h3 className="font-extrabold text-brand-800">{copy.title}</h3>

      {erasing ? (
        <p className="mt-1.5 leading-7 text-ink-700">
          سيُحذف حساب {r.user?.name} وملفات حمايته وأجهزته ورقمه، ولا يمكن التراجع. تتوقف الحماية على موبايله ويصبح حذف
          التطبيق ممكنًا. لو أردت مراسلته، فافعل ذلك قبل الحذف.
        </p>
      ) : (
        <>
          {panel === "approve" && (
            <label className="mt-3 flex cursor-pointer items-start gap-3 rounded-xl bg-white p-3">
              <input
                type="checkbox"
                checked={allowUninstall}
                onChange={(e) => setAllowUninstall(e.target.checked)}
                className="mt-1 size-5 shrink-0 accent-brand-500"
              />
              <span>
                <span className="block font-bold text-brand-800">اسمح له بحذف التطبيق أيضًا</span>
                <span className="block text-sm leading-6 text-ink-600">
                  {r.wantsUninstall ? "طلب ذلك في طلبه." : "لم يطلب ذلك. بدونها تتوقف الحماية ويبقى التطبيق على موبايله."}
                </span>
              </span>
            </label>
          )}
          {isDelete && panel === "decline" && (
            <p className="mt-1.5 text-sm leading-6 text-ink-600">
              حذف البيانات حق لصاحبها، ويشترطه متجر Google Play. ارفض لسبب واضح فقط، وأخبره كيف يكمل.
            </p>
          )}
          <label className="mt-4 block text-sm font-bold text-ink-700" htmlFor={`reply-${r.id}`}>
            {panel === "approve" ? "رسالة له (اختياري)" : "رسالتك له"}
          </label>
          <textarea
            id={`reply-${r.id}`}
            value={reply}
            onChange={(e) => setReply(e.target.value)}
            maxLength={MAX_TEXT}
            rows={3}
            className="mt-1.5 w-full rounded-xl border-2 border-border bg-white px-3 py-2.5 leading-7 text-brand-800 outline-none focus:border-teal-400"
          />
          <div className="mt-2 flex flex-wrap gap-2">
            {(isDelete ? DELETE_SUGGESTIONS : SUGGESTIONS)[panel].map((s) => (
              <button
                key={s}
                type="button"
                onClick={() => setReply(s)}
                className="rounded-2xl border border-border bg-white px-3 py-1.5 text-start text-xs leading-5 text-ink-600 transition-colors hover:border-brand-200 hover:text-brand-700"
              >
                {s}
              </button>
            ))}
          </div>
        </>
      )}

      <div className="mt-4 flex flex-wrap gap-2.5">
        <button
          type="button"
          onClick={submit}
          disabled={pending || (panel !== "approve" && !reply.trim())}
          className={cn(BTN, "text-white", erasing ? "bg-red-600 hover:bg-red-700" : "bg-brand-500 hover:bg-brand-600")}
        >
          {pending && <Loader2 className="size-4 animate-spin" />}
          {copy.confirm}
        </button>
        <button type="button" onClick={onClose} disabled={pending} className={cn(BTN, OUTLINE)}>
          رجوع
        </button>
      </div>
    </div>
  );
}
