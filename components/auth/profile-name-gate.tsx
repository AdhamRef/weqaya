"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import {
  Loader2,
  ShieldCheck,
  Sparkles,
  FolderPlus,
  HeartHandshake,
  UserPlus,
  Check,
} from "lucide-react";
import { Logo } from "@/components/ui/logo";
import { finalizeAssessment } from "@/app/actions";
import type { BeneficiaryKind } from "@/lib/beneficiary";
import {
  BeneficiarySection,
  beneficiaryReady,
  emptyBeneficiary,
  type BeneficiaryValue,
} from "@/components/auth/beneficiary-section";
import { cn } from "@/lib/utils";

interface SavedBeneficiary {
  name: string;
  phone: string;
  kind: string;
}

/**
 * Shown when a signed-in person finishes another quiz that will create a new
 * NextDNS profile.
 *
 * • Protecting themselves → just name the profile.
 * • Protecting someone else → capture that person/family (required); the name
 *   becomes the profile's name. They can also pick someone they've helped
 *   before, in which case they type a distinguishing profile name.
 */
export function ProfileNameGate({
  token,
  defaultName,
  existingNames = [],
  beneficiaryKind = null,
  existingBeneficiaries = [],
}: {
  token: string;
  defaultName: string;
  /** Profile names this user already used — blocks duplicates before submit. */
  existingNames?: string[];
  /** Set when the quiz audience means this profile is for someone else. */
  beneficiaryKind?: BeneficiaryKind | null;
  /** People/families this user has protected before (for the "reuse" picker). */
  existingBeneficiaries?: SavedBeneficiary[];
}) {
  const router = useRouter();
  const [name, setName] = useState("");
  const [bene, setBene] = useState<BeneficiaryValue>(emptyBeneficiary);
  // For the beneficiary flow: "new" person/family, or an index into the saved list.
  const [pick, setPick] = useState<"new" | number>("new");
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);

  const isBene = !!beneficiaryKind;
  const selectedExisting =
    isBene && typeof pick === "number"
      ? existingBeneficiaries[pick] ?? null
      : null;
  const usingNew = isBene && pick === "new";

  // Whether the profile-name input is shown: always for self, and for an
  // existing beneficiary (to tell a second profile apart from earlier ones).
  const showNameInput = !isBene || !!selectedExisting;

  const trimmed = name.trim();
  // The label the profile ends up with (drives duplicate checks + naming).
  const effectiveLabel = usingNew ? bene.name.trim() : trimmed;
  const isDuplicate =
    effectiveLabel.length > 0 &&
    existingNames.some((n) => n.toLowerCase() === effectiveLabel.toLowerCase());

  const canSubmit =
    !isDuplicate &&
    (usingNew ? beneficiaryReady(bene) : effectiveLabel.length > 0);

  function submit() {
    setError(null);
    if (isDuplicate) {
      setError(`لديك ملف باسم «${effectiveLabel}» بالفعل. اختر اسمًا مختلفًا.`);
      return;
    }
    if (usingNew && !beneficiaryReady(bene)) {
      setError("أدخل اسم ورقم من تحميه لإكمال إعداد حمايته.");
      return;
    }
    if (!usingNew && effectiveLabel.length === 0) {
      setError("اكتب اسمًا لهذا الملف.");
      return;
    }

    const contact = isBene
      ? usingNew
        ? { name: bene.name.trim(), phone: bene.phone.trim() }
        : selectedExisting
          ? { name: selectedExisting.name, phone: selectedExisting.phone }
          : undefined
      : undefined;
    // For a new beneficiary the name IS the profile label; otherwise send the
    // typed profile name.
    const profileNameArg = usingNew ? "" : trimmed;

    startTransition(async () => {
      try {
        const res = await finalizeAssessment(token, profileNameArg, contact);
        if (res.ok && res.token) {
          try {
            if (res.assessmentId)
              window.sessionStorage.setItem("weqaya:aid", res.assessmentId);
          } catch {
            /* harmless */
          }
          router.replace(`/activate?a=${res.token}`);
          return;
        }
        setError(res.error ?? "تعذّر تجهيز الملف. حاول مرة أخرى.");
      } catch {
        setError("تعذّر تجهيز الملف. حاول مرة أخرى.");
      }
    });
  }

  const newLabel = beneficiaryKind === "family" ? "عائلة جديدة" : "شخص جديد";

  return (
    <div className="flex min-h-dvh flex-col items-center justify-center bg-aurora px-4 py-5 sm:py-8">
      <div className="w-full max-w-md">
        <div className="mb-5 flex justify-center sm:mb-6">
          <Logo />
        </div>

        <div className="rounded-3xl border border-border bg-white p-6 shadow-card sm:p-8">
          <div className="text-center">
            <div className="relative mx-auto flex size-16 items-center justify-center">
              <span className="absolute inset-0 rounded-2xl bg-mint-300/40 animate-pulse-ring" />
              <span className="relative flex size-16 items-center justify-center rounded-2xl bg-linear-to-br from-mint-400 to-teal-500 text-white shadow-glow">
                {isBene ? (
                  <HeartHandshake className="size-8" />
                ) : (
                  <FolderPlus className="size-8" />
                )}
              </span>
            </div>
            <span className="mt-3.5 inline-flex items-center gap-1.5 rounded-full bg-mint-100 px-3.5 py-1 text-xs font-bold text-mint-700">
              <Sparkles className="size-3.5" />
              توصيتك جاهزة
            </span>
            <h1 className="mt-3 text-2xl font-extrabold leading-snug text-brand-800">
              {isBene ? (
                <>
                  مَن <span className="text-gradient">تريد حمايته؟</span>
                </>
              ) : (
                <>
                  سمِّ <span className="text-gradient">ملف الحماية الجديد</span>
                </>
              )}
            </h1>
            <p className="mt-2 text-sm leading-6 text-ink-500">
              {isBene
                ? "سنجهّز الحماية باسمه ونبقى على تواصل بشأنها — يظهر باسمه في لوحتك وفي حسابك."
                : "أعطِ هذا الملف اسمًا يميّزه عن ملفاتك الأخرى — سيظهر باسمه في لوحتك وفي حسابك على NextDNS."}
            </p>
          </div>

          <form
            action={submit}
            className="mt-6 space-y-3.5"
            onSubmit={(e) => {
              e.preventDefault();
              submit();
            }}
          >
            {/* Reuse someone already helped, or add a new person/family. */}
            {isBene && existingBeneficiaries.length > 0 && (
              <div>
                <p className="mb-1.5 text-sm font-bold text-brand-700">
                  لمن هذه الحماية؟
                </p>
                <div className="flex flex-wrap gap-2">
                  <ChooserChip
                    active={usingNew}
                    onClick={() => setPick("new")}
                    icon={<UserPlus className="size-4" />}
                  >
                    {newLabel}
                  </ChooserChip>
                  {existingBeneficiaries.map((b, i) => (
                    <ChooserChip
                      key={`${b.name}-${b.phone}`}
                      active={pick === i}
                      onClick={() => setPick(i)}
                      icon={<HeartHandshake className="size-4" />}
                    >
                      {b.name}
                    </ChooserChip>
                  ))}
                </div>
              </div>
            )}

            {/* New person/family — capture their details (required). */}
            {usingNew && (
              <BeneficiarySection
                kind={beneficiaryKind!}
                value={bene}
                onChange={setBene}
              />
            )}

            {/* Chosen an existing person — confirm who, then name this profile. */}
            {selectedExisting && (
              <div className="rounded-2xl border border-teal-100 bg-teal-50/40 px-3.5 py-2.5 text-sm">
                <span className="font-bold text-brand-800">
                  حماية جديدة لـ {selectedExisting.name}
                </span>
                <span className="mt-0.5 block font-latin text-xs text-ink-500">
                  {selectedExisting.phone}
                </span>
              </div>
            )}

            {showNameInput && (
              <div>
                <label
                  htmlFor="profileName"
                  className="mb-1 block text-sm font-bold text-brand-700"
                >
                  اسم الملف
                </label>
                <input
                  id="profileName"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  maxLength={60}
                  autoFocus={!isBene}
                  placeholder={
                    selectedExisting
                      ? "مثال: أجهزة المنزل، هاتف الأب"
                      : defaultName
                        ? `مثال: ${defaultName}`
                        : "مثال: أجهزة أحمد، غرفة الأطفال"
                  }
                  className="w-full rounded-xl border-2 border-border bg-surface-muted px-4 py-2.5 text-brand-800 outline-none transition-colors placeholder:text-ink-300 focus:border-teal-400 focus:bg-white"
                />
                {selectedExisting && (
                  <p className="mt-1.5 text-xs text-ink-400">
                    اسم يميّز هذا الملف عن ملفات {selectedExisting.name} السابقة.
                  </p>
                )}
                {isDuplicate && (
                  <p className="mt-1.5 text-xs font-bold text-red-500">
                    لديك ملف بهذا الاسم بالفعل — اختر اسمًا مختلفًا.
                  </p>
                )}
              </div>
            )}

            {/* New-beneficiary duplicate (their name collides with an old profile). */}
            {usingNew && isDuplicate && (
              <p className="text-xs font-bold text-red-500">
                لديك ملف باسم «{effectiveLabel}» بالفعل. اختره من القائمة بالأعلى
                لإضافة ملف جديد له باسم مختلف.
              </p>
            )}

            {error && (
              <p className="rounded-xl bg-red-50 px-4 py-3 text-sm font-bold text-red-600">
                {error}
              </p>
            )}

            <button
              type="submit"
              disabled={pending || !canSubmit}
              className="inline-flex w-full items-center justify-center gap-2 rounded-full bg-brand-500 px-6 py-3.5 font-bold text-white shadow-soft transition-all hover:bg-brand-600 hover:shadow-card active:scale-[0.98] disabled:opacity-60"
            >
              {pending ? (
                <Loader2 className="size-5 animate-spin" />
              ) : (
                <ShieldCheck className="size-5" />
              )}
              جهّز الحماية وأظهر التوصية
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}

function ChooserChip({
  active,
  onClick,
  icon,
  children,
}: {
  active: boolean;
  onClick: () => void;
  icon: React.ReactNode;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full border-2 px-3.5 py-1.5 text-sm font-bold transition-all",
        active
          ? "border-teal-400 bg-teal-400 text-white shadow-soft"
          : "border-border bg-white text-ink-600 hover:border-brand-200",
      )}
    >
      {active ? <Check className="size-4" strokeWidth={3} /> : icon}
      {children}
    </button>
  );
}
