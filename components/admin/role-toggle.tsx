"use client";

import { useTransition } from "react";
import { useRouter } from "next/navigation";
import { Loader2, ShieldCheck, ShieldOff } from "lucide-react";
import { setUserRole } from "@/app/admin/actions";
import { toast } from "@/components/ui/toast";
import { cn } from "@/lib/utils";

/** Grant/revoke admin rights for a user (hidden for your own account). */
export function RoleToggle({
  userId,
  role,
  isSelf,
}: {
  userId: string;
  role: "user" | "admin";
  isSelf: boolean;
}) {
  const [pending, start] = useTransition();
  const router = useRouter();
  const isAdmin = role === "admin";

  if (isSelf) {
    return (
      <span className="inline-flex items-center gap-1.5 rounded-full bg-brand-50 px-3 py-1.5 text-xs font-bold text-brand-600">
        <ShieldCheck className="size-4" />
        أنت (مدير)
      </span>
    );
  }

  function toggle() {
    start(async () => {
      const res = await setUserRole(userId, isAdmin ? "user" : "admin");
      if (res.ok) {
        toast(isAdmin ? "تمت إزالة صلاحية الإدارة" : "تم منح صلاحية الإدارة");
        router.refresh();
      } else {
        toast(res.error ?? "تعذّر تحديث الصلاحية");
      }
    });
  }

  return (
    <button
      type="button"
      onClick={toggle}
      disabled={pending}
      className={cn(
        "inline-flex items-center gap-2 rounded-full border-2 px-4 py-2 text-sm font-bold transition-colors disabled:opacity-60",
        isAdmin
          ? "border-amber-200 bg-white text-amber-600 hover:bg-amber-50"
          : "border-brand-200 bg-white text-brand-600 hover:bg-brand-50",
      )}
    >
      {pending ? (
        <Loader2 className="size-4 animate-spin" />
      ) : isAdmin ? (
        <ShieldOff className="size-4" />
      ) : (
        <ShieldCheck className="size-4" />
      )}
      {isAdmin ? "إزالة صلاحية الإدارة" : "ترقية إلى مدير"}
    </button>
  );
}
