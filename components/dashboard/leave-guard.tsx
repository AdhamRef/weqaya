"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Loader2 } from "lucide-react";
import { btn } from "@/components/app-ui/kit";

/** The part of the Navigation API used here; missing from older browsers. */
interface NavigateEvent extends Event {
  navigationType: string;
  destination: { url: string; key: string };
}
interface Navigation extends EventTarget {
  traverseTo(key: string): unknown;
}

/**
 * Asks before unsaved changes are lost: on links, on the phone's back button (where
 * the browser allows it), and on closing or reloading the tab.
 */
export function LeaveGuard({ pending, onSave }: { pending: boolean; onSave: () => Promise<boolean> }) {
  const router = useRouter();
  const ref = useRef<HTMLDialogElement>(null);
  const leaving = useRef(false);
  const [go, setGo] = useState<(() => void) | null>(null);

  useEffect(() => {
    const elsewhere = (url: URL) => url.origin !== location.origin || url.pathname !== location.pathname;

    const onClick = (e: MouseEvent) => {
      const link = (e.target as Element | null)?.closest?.("a[href]") as HTMLAnchorElement | null;
      if (!link || link.target === "_blank" || link.download || e.button !== 0) return;
      if (e.ctrlKey || e.metaKey || e.shiftKey || e.altKey) return;
      const url = new URL(link.href);
      if (leaving.current || url.origin !== location.origin || !elsewhere(url)) return;
      e.preventDefault();
      e.stopPropagation();
      setGo(() => () => router.push(url.pathname + url.search + url.hash));
    };
    const onUnload = (e: BeforeUnloadEvent) => {
      if (!leaving.current) e.preventDefault();
    };
    const nav = (window as unknown as { navigation?: Navigation }).navigation;
    const onNavigate = (event: Event) => {
      const e = event as NavigateEvent;
      if (leaving.current || e.navigationType !== "traverse" || !e.cancelable || !elsewhere(new URL(e.destination.url))) return;
      const { key } = e.destination;
      e.preventDefault();
      setGo(() => () => nav?.traverseTo(key));
    };

    document.addEventListener("click", onClick, true);
    window.addEventListener("beforeunload", onUnload);
    nav?.addEventListener("navigate", onNavigate);
    return () => {
      document.removeEventListener("click", onClick, true);
      window.removeEventListener("beforeunload", onUnload);
      nav?.removeEventListener("navigate", onNavigate);
    };
  }, [router]);

  useEffect(() => {
    if (go) ref.current?.showModal();
    else ref.current?.close();
  }, [go]);

  function leave() {
    leaving.current = true;
    go?.();
  }

  return (
    <dialog
      ref={ref}
      aria-labelledby="leave-title"
      onClose={() => setGo(null)}
      onClick={(e) => e.target === ref.current && setGo(null)}
      className="m-auto w-[calc(100%-2rem)] max-w-md rounded-3xl border border-border bg-white p-0 shadow-lift backdrop:bg-brand-950/50"
    >
      <div className="p-6">
        <h2 id="leave-title" className="text-xl font-extrabold text-brand-800">
          لم تحفظ تغييراتك
        </h2>
        <p className="mt-1.5 leading-7 text-ink-600">إن خرجت الآن، يبقى كل شيء كما كان قبلها.</p>
        <div className="mt-6 grid gap-2.5">
          <button
            type="button"
            disabled={pending}
            onClick={async () => {
              if (await onSave()) leave();
              else setGo(null);
            }}
            className={btn("primary")}
          >
            {pending && <Loader2 className="size-4.5 animate-spin" />}
            احفظ واخرج
          </button>
          <button type="button" disabled={pending} onClick={leave} className={btn("outline")}>
            اخرج دون حفظ
          </button>
          <button type="button" disabled={pending} onClick={() => setGo(null)} className={btn("outline", "border-transparent!")}>
            أكمل التعديل
          </button>
        </div>
      </div>
    </dialog>
  );
}
