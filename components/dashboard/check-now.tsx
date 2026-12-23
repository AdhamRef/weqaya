"use client";

import { useEffect, useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Loader2, RotateCw } from "lucide-react";
import { btn } from "@/components/app-ui/kit";

/** Reads the activity again. When some shows up, the page changes and this goes away. */
export function CheckNow() {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [checked, setChecked] = useState(false);
  const pressed = useRef(false);

  // The good news is at the top of the page.
  useEffect(
    () => () => {
      if (pressed.current) window.scrollTo({ top: 0 });
    },
    [],
  );

  function check() {
    pressed.current = true;
    setChecked(true);
    startTransition(() => router.refresh());
  }

  return (
    <>
      <button type="button" onClick={check} disabled={pending} className={btn("primary", "w-full sm:w-auto")}>
        {pending ? <Loader2 className="size-4.5 animate-spin" /> : <RotateCw className="size-4.5" />}
        {pending ? "جارٍ التحقّق" : "تحقّق الآن"}
      </button>
      <p role="status" className="text-sm leading-6 text-ink-700 not-empty:mt-2.5">
        {checked && !pending && "لا نرى نشاطًا جديدًا حتى الآن. انتظر دقيقة ثم حاول مرة أخرى."}
      </p>
    </>
  );
}
