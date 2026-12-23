"use client";

/** The pieces every question is built from. Rules in DASHBOARD.md, "The questionnaire". */
import { useEffect, useRef } from "react";
import { Check, Lock } from "lucide-react";
import { Icon } from "@/components/icon";
import { cn } from "@/lib/utils";

/** A question: its title takes focus on arrival, so screen readers hear where they are. */
export function Step({
  title,
  subtitle,
  focus,
  children,
}: {
  title: string;
  subtitle: string;
  /** False on the very first screen, which nobody navigated to yet. */
  focus: boolean;
  children: React.ReactNode;
}) {
  const ref = useRef<HTMLHeadingElement>(null);
  useEffect(() => {
    if (focus) ref.current?.focus({ preventScroll: true });
  }, [focus]);
  return (
    <div className="animate-fade-up [animation-duration:.35s]">
      <h1
        ref={ref}
        tabIndex={-1}
        className="text-balance text-[1.75rem] font-extrabold leading-tight text-brand-800 outline-none sm:text-4xl"
      >
        {title}
      </h1>
      <p className="mt-2.5 text-pretty text-base leading-7 text-ink-600 sm:text-lg">{subtitle}</p>
      <div className="mt-7 sm:mt-9">{children}</div>
    </div>
  );
}

export function GroupTitle({ children, hint }: { children: React.ReactNode; hint?: React.ReactNode }) {
  return (
    <div className="mb-3">
      <h2 className="text-lg font-extrabold text-brand-800">{children}</h2>
      {hint && <p className="mt-0.5 text-sm leading-6 text-ink-600">{hint}</p>}
    </div>
  );
}

const card = (active: boolean) =>
  cn(
    "rounded-2xl border-2 bg-white text-start transition-[border-color,background-color,box-shadow,transform] duration-200 active:scale-[.985]",
    active ? "border-teal-600 bg-teal-50/60" : "border-transparent shadow-soft ring-1 ring-border hover:shadow-card hover:ring-brand-200",
  );

function Tick({ active, round = true }: { active: boolean; round?: boolean }) {
  return (
    <span
      aria-hidden
      className={cn(
        "flex size-6 shrink-0 items-center justify-center border-2 transition-colors",
        round ? "rounded-full" : "rounded-lg",
        active ? "border-teal-600 bg-teal-600 text-white" : "border-ink-300 text-transparent",
      )}
    >
      <Check className="size-4" strokeWidth={3} />
    </span>
  );
}

/** A big choice with room for an icon and a line of explanation. */
export function ChoiceCard({
  icon,
  label,
  description,
  active,
  multi = false,
  onClick,
}: {
  icon: string;
  label: string;
  description?: string;
  active: boolean;
  multi?: boolean;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      aria-pressed={active}
      onClick={onClick}
      className={cn(card(active), "relative flex min-h-24 items-center gap-4 p-4 sm:min-h-44 sm:flex-col sm:items-start sm:justify-between sm:p-5")}
    >
      <span
        className={cn(
          "flex size-13 shrink-0 items-center justify-center rounded-2xl transition-colors sm:size-14",
          active ? "bg-teal-600 text-white" : "bg-brand-50 text-brand-500",
        )}
      >
        <Icon name={icon} className="size-6.5" strokeWidth={1.75} />
      </span>
      <span className="min-w-0 flex-1 sm:flex-none">
        <span className="block text-lg font-extrabold text-brand-800">{label}</span>
        {description && <span className="mt-0.5 block text-sm leading-6 text-ink-600">{description}</span>}
      </span>
      <span className="sm:absolute sm:inset-e-5 sm:top-5">
        <Tick active={active} round={!multi} />
      </span>
    </button>
  );
}

/** One line of a small set: Windows version, router company. */
export function ChoiceRow({ children, active, onClick, img }: { children: React.ReactNode; active: boolean; onClick: () => void; img?: string }) {
  return (
    <button type="button" aria-pressed={active} onClick={onClick} className={cn(card(active), "flex min-h-14 items-center gap-3 px-4 py-2.5")}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      {img && <img src={img} alt="" width={24} height={24} loading="lazy" className="size-6 object-contain" />}
      <span className="flex-1 font-bold text-brand-800">{children}</span>
      <Tick active={active} />
    </button>
  );
}

/** Rows of switches in one white card. */
export function SwitchList({ children }: { children: React.ReactNode }) {
  return <div className="divide-y divide-border overflow-hidden rounded-2xl bg-white shadow-soft ring-1 ring-border">{children}</div>;
}

export function SwitchRow({
  icon,
  title,
  description,
  checked,
  locked = false,
  onChange,
}: {
  icon: string;
  title: string;
  description?: string;
  checked: boolean;
  /** Always on. A lock instead of a dead switch: it isn't broken, it's a promise. */
  locked?: boolean;
  onChange?: () => void;
}) {
  const body = (
    <>
      <span
        className={cn(
          "flex size-11 shrink-0 items-center justify-center rounded-xl transition-colors",
          checked ? "bg-teal-50 text-teal-600" : "bg-ink-100 text-ink-500",
        )}
      >
        <Icon name={icon} className="size-5.5" strokeWidth={1.75} />
      </span>
      <span className="min-w-0 flex-1">
        <span className="block font-bold text-brand-800">{title}</span>
        {description && <span className="block text-sm leading-6 text-ink-600">{description}</span>}
      </span>
      {locked ? (
        <span className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-full bg-mint-50 px-2.5 py-1.5 text-xs font-bold text-mint-800">
          <Lock className="size-3.5" strokeWidth={2.5} />
          دائمًا
        </span>
      ) : (
        <span aria-hidden className={cn("relative h-7 w-12 shrink-0 rounded-full transition-colors", checked ? "bg-teal-600" : "bg-ink-300")}>
          <span
            className={cn("absolute top-1 size-5 rounded-full bg-white shadow transition-[inset]", checked ? "inset-s-6" : "inset-s-1")}
          />
        </span>
      )}
    </>
  );
  const cls = "flex min-h-18 w-full items-center gap-3.5 px-4 py-3 text-start sm:px-5";
  return locked ? (
    <div className={cls}>{body}</div>
  ) : (
    <button type="button" role="switch" aria-checked={checked} onClick={onChange} className={cn(cls, "transition-colors hover:bg-surface-muted")}>
      {body}
    </button>
  );
}
