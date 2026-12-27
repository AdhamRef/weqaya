"use client";

import { useState, useTransition } from "react";
import { Copy, Download, Eye, EyeOff, Loader2, Pencil, QrCode } from "lucide-react";
import { btn, field } from "@/components/app-ui/kit";
import { toast } from "@/components/ui/toast";
import { hideLink, setLinkCost } from "@/lib/admin-actions";

export interface ToolLink {
  code: string;
  url: string;
  /** The QR code of the link, drawn on the server. */
  qr: string;
  cost: number;
  hidden: boolean;
  kind: string | null;
}

const QR_SIZE = 1200;

/** As a picture, large enough to print: designers and influencers can't use an SVG everywhere. */
async function downloadQr(link: ToolLink) {
  const img = new Image();
  img.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(link.qr)}`;
  await img.decode();
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = QR_SIZE;
  const ctx = canvas.getContext("2d")!;
  ctx.imageSmoothingEnabled = false;
  ctx.drawImage(img, 0, 0, QR_SIZE, QR_SIZE);
  const a = document.createElement("a");
  a.href = canvas.toDataURL("image/png");
  a.download = `weekaya-${link.code}.png`;
  a.click();
}

export function LinkTools({ link }: { link: ToolLink }) {
  const [open, setOpen] = useState<"qr" | "cost" | null>(null);
  const [pending, start] = useTransition();
  const toggle = (what: "qr" | "cost") => setOpen((o) => (o === what ? null : what));

  const copy = () =>
    navigator.clipboard.writeText(link.url).then(
      () => toast("نسخنا الرابط"),
      () => toast("تعذّر النسخ. حدّد الرابط وانسخه بنفسك.", "error"),
    );
  const run = (job: () => Promise<{ ok: boolean }>, done: string) =>
    start(async () => {
      const { ok } = await job();
      if (ok) setOpen(null);
      toast(ok ? done : "لم يُحفظ التغيير. حاول مرة أخرى.", ok ? "success" : "error");
    });

  return (
    <>
      <p dir="ltr" className="mt-1 break-all text-end font-latin text-sm text-ink-600">
        {link.url.replace(/^https?:\/\//, "")}
      </p>
      <div className="mt-3 flex flex-wrap gap-2">
        <button type="button" onClick={copy} className={btn("soft")}>
          <Copy className="size-4" />
          انسخ الرابط
        </button>
        <button type="button" onClick={() => toggle("qr")} aria-expanded={open === "qr"} className={btn("outline")}>
          <QrCode className="size-4" />
          رمز QR
        </button>
        {link.kind && (
          <>
            <button type="button" onClick={() => toggle("cost")} aria-expanded={open === "cost"} className={btn("outline")}>
              <Pencil className="size-4" />
              التكلفة
            </button>
            <button
              type="button"
              disabled={pending}
              onClick={() => run(() => hideLink(link.code, !link.hidden), link.hidden ? "عاد الرابط إلى القائمة" : "أخفيناه. الرابط نفسه ما زال يعمل.")}
              className={btn("outline")}
            >
              {link.hidden ? <Eye className="size-4" /> : <EyeOff className="size-4" />}
              {link.hidden ? "أظهره" : "أخفِه"}
            </button>
          </>
        )}
      </div>

      {open === "qr" && (
        <div className="mt-4 flex flex-wrap items-center gap-5">
          <div role="img" aria-label="رمز QR للرابط" className="size-44 rounded-xl border border-border p-2 [&>svg]:size-full" dangerouslySetInnerHTML={{ __html: link.qr }} />
          <div className="max-w-xs">
            <p className="leading-7 text-ink-700">ضعه على بوستر أو في آخر فيديو. من يصوّره بموبايله يفتح نفس الرابط.</p>
            <button
              type="button"
              onClick={() => downloadQr(link).catch(() => toast("تعذّر تحميل الصورة. حاول مرة أخرى.", "error"))}
              className={btn("primary", "mt-3")}
            >
              <Download className="size-4" />
              حمّله صورة
            </button>
          </div>
        </div>
      )}

      {open === "cost" && (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            const cost = new FormData(e.currentTarget).get("cost");
            run(() => setLinkCost(link.code, cost), "حفظنا التكلفة");
          }}
          className="mt-4 flex max-w-sm items-end gap-2"
        >
          <div className="min-w-0 flex-1">
            <label htmlFor={`cost-${link.code}`} className="mb-1.5 block text-sm font-bold text-ink-700">
              كل ما دفعته، بالجنيه
            </label>
            <input id={`cost-${link.code}`} name="cost" type="number" inputMode="numeric" min={0} step={1} dir="ltr" defaultValue={link.cost} className={field} />
          </div>
          <button type="submit" disabled={pending} className={btn("primary")}>
            {pending && <Loader2 className="size-4 animate-spin" />}
            احفظ
          </button>
        </form>
      )}
    </>
  );
}
