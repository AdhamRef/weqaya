/**
 * The building blocks of every signed-in page. Rules in DASHBOARD.md.
 * No state in here, so server and client components can both use it.
 */
import Link from "next/link";
import { ArrowRight, MessageCircle, Phone, type LucideIcon } from "lucide-react";
import { digitsOnly } from "@/lib/phone";
import { cn } from "@/lib/utils";

/** Numbers people read are in Arabic digits. Phone numbers and codes stay Latin. */
export const num = (n: number) => n.toLocaleString("ar-EG");

export type Tone = "good" | "wait" | "bad" | "info" | "quiet";

const SOFT: Record<Tone, string> = {
  good: "bg-mint-50 text-mint-800 ring-mint-200",
  wait: "bg-amber-50 text-amber-900 ring-amber-200",
  bad: "bg-red-50 text-red-700 ring-red-200",
  info: "bg-brand-50 text-brand-700 ring-brand-100",
  quiet: "bg-surface-muted text-ink-600 ring-border",
};
const DOT: Record<Tone, string> = {
  good: "bg-mint-500",
  wait: "bg-amber-400",
  bad: "bg-red-500",
  info: "bg-brand-400",
  quiet: "bg-ink-300",
};
const ICON: Record<Tone, string> = {
  good: "bg-mint-100 text-mint-700",
  wait: "bg-amber-100 text-amber-800",
  bad: "bg-red-50 text-red-600",
  info: "bg-brand-50 text-brand-600",
  quiet: "bg-ink-100 text-ink-600",
};

/* ── Buttons ── */

const BTN =
  "inline-flex min-h-11 items-center justify-center gap-2 whitespace-nowrap rounded-xl px-5 text-sm font-bold transition-colors disabled:pointer-events-none disabled:opacity-60";
const BTN_KIND = {
  primary: "bg-brand-500 text-white shadow-soft hover:bg-brand-600",
  outline: "border border-ink-200 bg-white text-brand-700 hover:border-brand-300 hover:bg-brand-50/50",
  soft: "bg-brand-50 text-brand-700 hover:bg-brand-100",
  whatsapp: "border border-mint-200 bg-mint-50 text-mint-800 hover:bg-mint-100",
  danger: "bg-red-600 text-white hover:bg-red-700",
  dangerSoft: "text-red-600 hover:bg-red-50",
};

export function btn(kind: keyof typeof BTN_KIND = "primary", className?: string) {
  return cn(BTN, BTN_KIND[kind], className);
}

/** A square icon button. Always pass aria-label and title to the element. */
export const iconBtn =
  "flex size-11 shrink-0 items-center justify-center rounded-xl border border-ink-200 bg-white text-brand-600 transition-colors hover:border-brand-300 hover:bg-brand-50";

export const field =
  "min-h-11 w-full rounded-xl border border-ink-300 bg-white px-3.5 text-base text-brand-800 outline-none transition-colors placeholder:text-ink-400 focus:border-teal-500 focus:ring-3 focus:ring-teal-100";

/* ── Page ── */

export function PageHeader({
  title,
  desc,
  back,
  children,
}: {
  title: React.ReactNode;
  desc?: React.ReactNode;
  back?: { href: string; label: string };
  /** Actions, main one first. */
  children?: React.ReactNode;
}) {
  return (
    <header className="mb-6 sm:mb-8">
      {back && (
        <Link
          href={back.href}
          className="mb-2 inline-flex min-h-11 items-center gap-1.5 text-sm font-bold text-ink-600 hover:text-brand-700"
        >
          <ArrowRight className="size-4" />
          {back.label}
        </Link>
      )}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="min-w-0">
          <h1 className="text-balance text-2xl font-extrabold leading-tight text-brand-800 group-data-guest/frame:text-4xl group-data-guest/frame:leading-snug group-data-guest/frame:text-white sm:text-3xl sm:group-data-guest/frame:text-5xl">{title}</h1>
          {desc && <p className="mt-1.5 max-w-2xl leading-7 text-ink-600 group-data-guest/frame:mt-3 group-data-guest/frame:text-lg group-data-guest/frame:leading-8 group-data-guest/frame:text-brand-100">{desc}</p>}
        </div>
        {children && <div className="flex flex-wrap gap-2.5">{children}</div>}
      </div>
    </header>
  );
}

export function Panel({
  title,
  desc,
  action,
  flush = false,
  className,
  children,
}: {
  title?: React.ReactNode;
  desc?: React.ReactNode;
  action?: React.ReactNode;
  /** No padding around the content, for lists and tables that reach the edges. */
  flush?: boolean;
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <section className={cn("overflow-hidden rounded-2xl border border-border bg-white shadow-soft", className)}>
      {(title || action) && (
        <div className={cn("flex items-start justify-between gap-3 px-5 pt-5", flush && "pb-4")}>
          <div className="min-w-0">
            {title && <h2 className="text-lg font-extrabold text-brand-800">{title}</h2>}
            {desc && <p className="mt-0.5 text-sm leading-6 text-ink-600">{desc}</p>}
          </div>
          {action}
        </div>
      )}
      <div className={flush ? "" : "p-5"}>{children}</div>
    </section>
  );
}

/* ── Small pieces ── */

/** State as words with a dot, never colour alone. */
export function Pill({ tone = "quiet", dot = true, children }: { tone?: Tone; dot?: boolean; children: React.ReactNode }) {
  return (
    <span className={cn("inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-2.5 py-1 text-xs font-bold ring-1", SOFT[tone])}>
      {dot && <span className={cn("size-1.5 rounded-full", DOT[tone])} />}
      {children}
    </span>
  );
}

export function IconTile({ icon: Icon, tone = "info", className }: { icon: LucideIcon; tone?: Tone; className?: string }) {
  return (
    <span className={cn("flex size-11 shrink-0 items-center justify-center rounded-xl", ICON[tone], className)}>
      <Icon className="size-5.5" />
    </span>
  );
}

export function Avatar({ name, className }: { name: string; className?: string }) {
  return (
    <span
      aria-hidden
      className={cn("flex size-11 shrink-0 items-center justify-center rounded-full bg-brand-50 font-extrabold text-brand-600", className)}
    >
      {name.trim().charAt(0) || "؟"}
    </span>
  );
}

/** One figure. With `href` the whole tile opens the list behind the number. */
export function Stat({ label, value, hint, href }: { label: string; value: React.ReactNode; hint?: React.ReactNode; href?: string }) {
  const body = (
    <>
      <span className="block text-sm font-bold text-ink-600">{label}</span>
      <span className="mt-1.5 block text-3xl font-extrabold leading-none text-brand-800">{value}</span>
      {hint && <span className="mt-2 block text-sm leading-5 text-ink-500">{hint}</span>}
    </>
  );
  const cls = "block rounded-2xl border border-border bg-white p-4 shadow-soft sm:p-5";
  return href ? (
    <Link href={href} className={cn(cls, "transition-colors hover:border-brand-300")}>
      {body}
    </Link>
  ) : (
    <div className={cls}>{body}</div>
  );
}

/** Something to know or do. One sentence of what, one of why, at most one action. */
export function Notice({
  tone = "info",
  icon,
  title,
  children,
  action,
}: {
  tone?: Tone;
  icon: LucideIcon;
  title: React.ReactNode;
  children?: React.ReactNode;
  action?: React.ReactNode;
}) {
  return (
    <div className={cn("flex flex-col gap-4 rounded-2xl p-4 ring-1 sm:flex-row sm:items-center sm:p-5", SOFT[tone])}>
      <div className="flex min-w-0 flex-1 items-start gap-3.5">
        <IconTile icon={icon} tone={tone} />
        <div className="min-w-0">
          <p className="font-extrabold text-brand-800">{title}</p>
          {children && <div className="mt-0.5 text-sm leading-6 text-ink-700">{children}</div>}
        </div>
      </div>
      {action && <div className="flex shrink-0 flex-wrap gap-2">{action}</div>}
    </div>
  );
}

/** Nothing here: say why, and what to do next if there is something to do. */
export function Empty({ icon: Icon, title, children, action }: { icon: LucideIcon; title: string; children?: React.ReactNode; action?: React.ReactNode }) {
  return (
    <div className="flex flex-col items-center px-6 py-12 text-center">
      <span className="flex size-16 items-center justify-center rounded-full bg-mint-50 text-mint-600">
        <Icon className="size-7" />
      </span>
      <p className="mt-4 text-lg font-extrabold text-brand-800">{title}</p>
      {children && <p className="mt-1 max-w-sm leading-7 text-ink-600">{children}</p>}
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}

/** Filters that live in the address, so they survive a refresh and the back button. */
export function TabLinks({ label, items }: { label: string; items: { href: string; label: string; count?: number; active: boolean }[] }) {
  return (
    <nav aria-label={label} className="flex max-w-full gap-1 overflow-x-auto rounded-2xl bg-ink-100 p-1 [scrollbar-width:none] sm:inline-flex">
      {items.map((t) => (
        <Link
          key={t.href}
          href={t.href}
          aria-current={t.active ? "page" : undefined}
          className={cn(
            "inline-flex min-h-11 flex-1 items-center justify-center gap-2 whitespace-nowrap rounded-xl px-4 text-sm font-bold transition-colors sm:flex-none",
            t.active ? "bg-white text-brand-800 shadow-soft" : "text-ink-600 hover:text-brand-700",
          )}
        >
          {t.label}
          {t.count !== undefined && <span className={t.active ? "text-ink-500" : "text-ink-500"}>{num(t.count)}</span>}
        </Link>
      ))}
    </nav>
  );
}

/** A phone number the reader can check: Latin, left to right. */
export function PhoneText({ phone, className }: { phone: string; className?: string }) {
  return (
    <span dir="ltr" className={cn("inline-block font-latin text-sm text-ink-600", className)}>
      {phone}
    </span>
  );
}

/** The number to reach someone on, and their account's when they asked for another. */
export function ReachOn({ phone, account }: { phone: string | null; account: string }) {
  if (!phone) return <PhoneText phone={account} />;
  return (
    <span className="inline-flex flex-wrap items-center gap-x-3 gap-y-1">
      <PhoneText phone={phone} className="font-bold text-brand-800" />
      <Pill tone="info" dot={false}>
        كتبه للتواصل
      </Pill>
      <span className="text-sm text-ink-600">
        رقم الحساب <PhoneText phone={account} />
      </span>
    </span>
  );
}

/** Reach a person in one tap. */
export function ContactButtons({ phone, message, compact = false }: { phone: string; message?: string; compact?: boolean }) {
  const wa = `https://wa.me/${digitsOnly(phone)}${message ? `?text=${encodeURIComponent(message)}` : ""}`;
  return (
    <>
      <a
        href={wa}
        target="_blank"
        rel="noopener noreferrer"
        aria-label="واتساب"
        title="واتساب"
        className={compact ? cn(iconBtn, "text-mint-700") : btn("whatsapp")}
      >
        <MessageCircle className="size-4.5" />
        {!compact && "واتساب"}
      </a>
      <a href={`tel:${phone}`} aria-label="اتصال" title="اتصال" className={compact ? iconBtn : btn("outline")}>
        <Phone className="size-4.5" />
        {!compact && "اتصال"}
      </a>
    </>
  );
}
