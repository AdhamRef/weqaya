"use client";

import { useEffect, useRef, useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Check,
  CheckCheck,
  Clock,
  Headset,
  Hourglass,
  Loader2,
  MessageCircle,
  MessageSquareText,
  PauseCircle,
  Trash2,
  TriangleAlert,
  X,
} from "lucide-react";
import { answerReview } from "@/app/admin/actions";
import { Avatar, btn, field, IconTile, num, Pill, ReachOn, type Tone } from "@/components/app-ui/kit";
import { toast } from "@/components/ui/toast";
import { cn } from "@/lib/utils";
import { digitsOnly } from "@/lib/phone";
import { MAX_TEXT } from "@/lib/review-reasons";
import { coverage, profileState, type AdminProfileRow } from "@/components/admin/types";
import type { AdminReview } from "@/lib/admin-reviews";

/** Dates arrive already worded, so server and browser always agree. */
export interface ReviewRow extends AdminReview {
  waited: string;
  /** The day an open deletion happens by itself. */
  eraseLabel: string | null;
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
  // Not offered: a deletion can't be refused.
  decline: [],
  message: [
    "وصلنا طلبك. هل تريد حذف الحساب كله، أم إيقاف الحماية على هذا الموبايل فقط؟",
    "هذا الحساب يحمي أجهزة أخرى في بيتك، وستتوقف حمايتها معه. لو لم تقصد ذلك، ألغِ الطلب من الإعدادات.",
    "قبل الحذف: لو كانت عندك مشكلة نقدر نحلّها، أخبرنا بها.",
  ],
};

const STATUS: Record<ReviewRow["status"], { label: string; tone: Tone }> = {
  pending: { label: "ينتظر ردك", tone: "wait" },
  approved: { label: "تمت الموافقة", tone: "good" },
  declined: { label: "مرفوض", tone: "bad" },
  cancelled: { label: "ألغاه صاحبه", tone: "quiet" },
};

/**
 * One request, in the order it is judged: who, what they want, their own words,
 * then the facts beside them, then the decision.
 */
export function ReviewCard({
  review: r,
  protections = [],
  showUser = true,
}: {
  review: ReviewRow;
  /** What a deletion would stop. Null when it couldn't be read. */
  protections?: AdminProfileRow[] | null;
  showUser?: boolean;
}) {
  const [panel, setPanel] = useState<Panel | null>(null);
  const isDelete = r.kind === "delete";
  const open = r.status === "pending";
  const KindIcon = isDelete ? Trash2 : PauseCircle;
  const what = isDelete ? "حذف الحساب" : "إيقاف الحماية";
  const who = showUser ? (r.user?.name ?? "الحساب محذوف") : what;

  return (
    <article
      id={`r-${r.id}`}
      aria-label={showUser ? `${who}: ${what}` : what}
      className="scroll-mt-24 overflow-hidden rounded-2xl border border-border bg-white shadow-soft target:border-amber-400 target:ring-3 target:ring-amber-100"
    >
      <div
        className={cn(
          "flex flex-wrap items-center justify-between gap-x-4 px-4 sm:px-6",
          // The links' tall touch areas already bring their own space.
          showUser && r.user ? "pb-3 pt-1 sm:pb-1 sm:pt-2" : "gap-y-3 pb-3 pt-4 sm:pt-5",
        )}
      >
        <div className="flex min-w-0 items-center gap-3">
          {showUser ? <Avatar name={r.user?.name ?? ""} /> : <IconTile icon={KindIcon} tone={isDelete ? "bad" : "wait"} />}
          <div className="min-w-0">
            <h2 className="text-lg font-extrabold leading-6 text-brand-800">
              {showUser && r.user ? (
                <Link href={`/admin/users/${r.user.id}`} className="flex min-h-[44px] items-end pb-0.5 hover:underline">
                  {who}
                </Link>
              ) : (
                who
              )}
            </h2>
            {showUser && r.user && (
              <a href={`tel:${r.phone ?? r.user.phone}`} className="inline-flex min-h-[44px] items-start pt-0.5 hover:underline">
                <ReachOn phone={r.phone} account={r.user.phone} />
              </a>
            )}
          </div>
        </div>
        {open ? (
          <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-50 px-3 py-1.5 text-sm font-bold text-amber-900 ring-1 ring-amber-200">
            <Hourglass className="size-4" />
            ينتظر {r.waited}
          </span>
        ) : (
          <span className="flex items-center gap-2.5 text-sm text-ink-600">
            {r.waited}
            {r.byTeam && r.status === "approved" ? (
              <Pill tone="info">من الفريق</Pill>
            ) : (
              <Pill tone={STATUS[r.status].tone}>{STATUS[r.status].label}</Pill>
            )}
          </span>
        )}
      </div>

      <div className="grid gap-x-8 gap-y-4 px-4 pb-4 pt-1 sm:px-6 sm:pb-5 lg:grid-cols-[minmax(0,1fr)_19rem]">
        <div className="min-w-0">
          {showUser && (
            <p className={cn("flex items-center gap-2 font-extrabold", isDelete ? "text-red-700" : "text-brand-800")}>
              <KindIcon className={cn("size-5 shrink-0", isDelete ? "text-red-600" : "text-amber-700")} />
              {r.byTeam ? what : open ? `يريد ${what}` : `طلب ${what}`}
            </p>
          )}
          {(r.user || r.details) && (
            <div className={cn("text-ink-700", showUser && "mt-2")}>
              <p className="leading-7">
                <span className="text-ink-600">السبب: </span>
                <span className="font-bold text-ink-800">{r.reason}</span>
              </p>
              {r.details && (
                <blockquote className="mt-1 whitespace-pre-wrap break-words text-lg leading-8 text-brand-800">«{r.details}»</blockquote>
              )}
            </div>
          )}
          {!showUser && r.user && r.phone && (
            <p className="mt-2">
              <ReachOn phone={r.phone} account={r.user.phone} />
            </p>
          )}
          {(r.wantsUninstall || r.wantsHelp) && (
            <ul className="mt-3 flex flex-wrap gap-x-5 gap-y-2 text-sm font-bold">
              {r.wantsHelp && (
                <li className="inline-flex items-center gap-1.5 text-teal-700">
                  <Headset className="size-4.5" />
                  طلب أن نتواصل معه
                </li>
              )}
              {r.wantsUninstall && (
                <li className="inline-flex items-center gap-1.5 text-red-700">
                  <Trash2 className="size-4.5" />
                  يريد حذف التطبيق أيضًا
                </li>
              )}
            </ul>
          )}
          {r.reply && (
            <div className="mt-4 border-s-3 border-teal-400 ps-3.5">
              <p className="text-sm font-bold text-ink-600">ردّك</p>
              <p className="whitespace-pre-wrap break-words leading-7 text-ink-700">{r.reply}</p>
            </div>
          )}
          <Delivery r={r} />
          {isDelete && open && r.user && (
            <p className="mt-3 flex items-start gap-1.5 text-sm font-bold leading-6 text-amber-800">
              <Clock className="mt-1 size-4 shrink-0" />
              <span>
                {r.eraseLabel
                  ? `يُحذف وحده يوم ${r.eraseLabel}، إلا لو ألغى صاحبه الطلب. لو شككت أن غيره أرسله، راسله الآن.`
                  : "طلب من إصدار قديم لا يُحذف وحده. احذفه أنت بعد أن تتأكد أن صاحبه ما زال يريد ذلك."}
              </span>
            </p>
          )}
          {isDelete && open && r.user && <AtStake protections={protections} />}
        </div>

        <Facts r={r} />
      </div>

      {open && r.user && (
        <div className="border-t border-border bg-surface-muted/60 px-4 py-4 sm:px-6">
          {panel ? (
            <AnswerPanel key={panel} review={r} protections={protections} panel={panel} onClose={() => setPanel(null)} />
          ) : (
            <div className="grid grid-cols-2 gap-2.5 sm:flex sm:flex-wrap">
              <button type="button" onClick={() => setPanel("approve")} className={btn("outline")}>
                {isDelete ? <Trash2 className="size-4.5" /> : <Check className="size-4.5" />}
                {isDelete ? "احذفه الآن" : "موافقة"}
              </button>
              {!isDelete && (
                <button type="button" onClick={() => setPanel("decline")} className={btn("outline")}>
                  <X className="size-4.5" />
                  رفض
                </button>
              )}
              <button type="button" onClick={() => setPanel("message")} className={btn("outline", "px-3 sm:px-5")}>
                <MessageSquareText className="size-4.5" />
                رسالة في التطبيق
              </button>
              <WhatsApp name={r.user.name} phone={r.phone ?? r.user.phone} isDelete={isDelete} />
            </div>
          )}
        </div>
      )}
    </article>
  );
}

/** An account may cover other people. Whoever deletes it should see them first. */
function AtStake({ protections }: { protections: AdminProfileRow[] | null }) {
  if (!protections) {
    return <p className="mt-4 text-sm font-bold leading-6 text-red-700">تعذّر تحميل حماياته. حدّث الصفحة قبل أن تقرر الحذف.</p>;
  }
  if (protections.length === 0) return <p className="mt-4 text-sm leading-6 text-ink-600">ليست عنده أي حماية.</p>;
  return (
    <div className="mt-4 text-sm leading-6">
      <p className="font-bold text-ink-800">حماياته التي ستُحذف معه</p>
      <ul className="mt-1 space-y-1.5">
        {protections.map((p) => (
          <li key={p.id} className="flex flex-wrap items-center gap-x-2.5 gap-y-1">
            <span>
              <span className="font-bold text-brand-800">{p.name}</span>، {coverage(p)}
            </span>
            <Pill tone={profileState(p).tone}>{profileState(p).label}</Pill>
          </li>
        ))}
      </ul>
    </div>
  );
}

/** What we know about the phone and the person, apart from what they wrote. */
function Facts({ r }: { r: ReviewRow }) {
  if (!r.device && !r.memberSince && r.earlier === 0) return null;
  return (
    <dl className="grid content-start gap-x-6 gap-y-2 border-t border-border pt-4 text-sm leading-6 lg:border-s lg:border-t-0 lg:ps-6 lg:pt-0">
      {r.device && (
        <>
          <Fact label="الحماية">
            <span className={cn("inline-flex items-start gap-1.5 font-bold", r.device.live ? "text-mint-700" : "text-ink-700")}>
              <span className={cn("mt-2 size-2 shrink-0 rounded-full", r.device.live ? "bg-mint-500" : "bg-ink-300")} />
              {r.device.live ? "تعمل الآن" : "لا تعمل"}
            </span>
          </Fact>
          {!r.device.live && r.lastSeenLabel && <Fact label="آخر ظهور">{r.lastSeenLabel}</Fact>}
          <Fact label="الموبايل">
            <bdi className="inline-block">{r.device.name}</bdi>
            {r.device.android && <span className="whitespace-nowrap">، أندرويد {r.device.android}</span>}
          </Fact>
        </>
      )}
      {r.memberSince && <Fact label="عضو منذ">{r.memberSince}</Fact>}
      {r.earlier > 0 && <Fact label="طلبات سابقة">{num(r.earlier)}</Fact>}
    </dl>
  );
}

function Fact({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="flex gap-3">
      <dt className="w-20 shrink-0 text-ink-600">{label}</dt>
      <dd className="min-w-0 text-ink-800">{children}</dd>
    </div>
  );
}

function WhatsApp({ name, phone, isDelete }: { name: string; phone: string; isDelete: boolean }) {
  const text = `السلام عليكم ${name}، معك فريق وقاية بخصوص طلب ${isDelete ? "حذف حسابك" : "إيقاف الحماية"}.`;
  return (
    <a
      href={`https://wa.me/${digitsOnly(phone)}?text=${encodeURIComponent(text)}`}
      target="_blank"
      rel="noopener noreferrer"
      className={btn("whatsapp")}
    >
      <MessageCircle className="size-4.5" />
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
    <Line>ستتوقف الحماية عندما يتصل الموبايل بالإنترنت، {uninstall}.</Line>
  );
}

function Line({ done = false, children }: { done?: boolean; children: React.ReactNode }) {
  return (
    <p className={cn("mt-3 flex items-start gap-1.5 text-sm font-bold leading-6", done ? "text-mint-700" : "text-amber-800")}>
      {done ? <CheckCheck className="mt-1 size-4 shrink-0" /> : <Clock className="mt-1 size-4 shrink-0" />}
      <span>{children}</span>
    </p>
  );
}

function AnswerPanel({
  review: r,
  protections,
  panel,
  onClose,
}: {
  review: ReviewRow;
  protections: AdminProfileRow[] | null;
  panel: Panel;
  onClose: () => void;
}) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [reply, setReply] = useState("");
  const [allowUninstall, setAllowUninstall] = useState(r.wantsUninstall);
  const titleRef = useRef<HTMLHeadingElement>(null);
  // The buttons it replaced are gone, so say where we are now.
  useEffect(() => titleRef.current?.focus(), []);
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
    <div className="max-w-2xl">
      <h3 ref={titleRef} tabIndex={-1} className={cn("flex items-center gap-2 text-lg font-extrabold outline-none", erasing ? "text-red-700" : "text-brand-800")}>
        {erasing && <TriangleAlert className="size-5 shrink-0" />}
        {copy.title}
      </h3>

      {erasing ? (
        <>
        <p className="mt-1.5 leading-7 text-ink-700">
          سيُحذف حساب {r.user?.name} وملفات حمايته وأجهزته ورقمه، ولا يمكن التراجع. تتوقف الحماية على موبايله ويصبح حذف
          التطبيق ممكنًا. لو أردت مراسلته، فافعل ذلك قبل الحذف.
        </p>
          {protections === null ? (
            <p className="mt-2 font-bold leading-7 text-red-700">تعذّر تحميل حماياته، فلا نعرف من سيبقى بدون حماية. حدّث الصفحة أولًا.</p>
          ) : (
            protections.length > 0 && (
              <p className="mt-2 font-bold leading-7 text-red-700">
                ستتوقف حماية: {protections.map((p) => `${p.name} (${coverage(p)})`).join("، ")}.
              </p>
            )
          )}
        </>
      ) : (
        <>
          {panel === "approve" && (
            <label className="mt-3 flex cursor-pointer items-start gap-3 py-1">
              <input
                type="checkbox"
                checked={allowUninstall}
                onChange={(e) => setAllowUninstall(e.target.checked)}
                className="mt-1 size-5.5 shrink-0 accent-brand-500"
              />
              <span>
                <span className="block font-bold text-brand-800">اسمح له بحذف التطبيق أيضًا</span>
                <span className="block text-sm leading-6 text-ink-600">
                  {r.wantsUninstall ? "طلب ذلك في طلبه." : "لم يطلب ذلك. بدونها تتوقف الحماية ويبقى التطبيق على موبايله."}
                </span>
              </span>
            </label>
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
            className={cn(field, "mt-1.5 block py-2.5 leading-7")}
          />
          <p className="mt-3 text-sm text-ink-600">أو ابدأ من جملة جاهزة وعدّلها:</p>
          <div className="mt-1.5 grid gap-2">
            {(isDelete ? DELETE_SUGGESTIONS : SUGGESTIONS)[panel].map((s) => (
              <button
                key={s}
                type="button"
                onClick={() => setReply(s)}
                className="min-h-11 rounded-xl border border-border bg-white px-3.5 py-2 text-start text-sm leading-6 text-ink-700 transition-colors hover:border-brand-300 hover:text-brand-700"
              >
                {s}
              </button>
            ))}
          </div>
        </>
      )}

      <div className="mt-5 flex flex-wrap gap-2.5">
        <button
          type="button"
          onClick={submit}
          disabled={pending || (panel !== "approve" && !reply.trim())}
          className={btn(erasing ? "danger" : "primary")}
        >
          {pending && <Loader2 className="size-4 animate-spin" />}
          {copy.confirm}
        </button>
        <button type="button" onClick={onClose} disabled={pending} className={btn("outline")}>
          رجوع
        </button>
      </div>
    </div>
  );
}
