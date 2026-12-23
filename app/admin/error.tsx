"use client";

import { useEffect } from "react";
import { RotateCcw, WifiOff } from "lucide-react";
import { btn, Notice } from "@/components/app-ui/kit";

/** A list that failed to load says so. It never looks like an empty one. */
export default function AdminError({ error, unstable_retry }: { error: Error & { digest?: string }; unstable_retry: () => void }) {
  useEffect(() => console.error(error), [error]);
  return (
    <Notice
      tone="bad"
      icon={WifiOff}
      title="تعذّر تحميل هذه الصفحة"
      action={
        <button type="button" onClick={() => unstable_retry()} className={btn("primary")}>
          <RotateCcw className="size-4.5" />
          أعد المحاولة
        </button>
      }
    >
      لم نستطع قراءة البيانات الآن، وقد يكون هناك من ينتظرك. لم يتغيّر شيء عند أحد.
    </Notice>
  );
}
