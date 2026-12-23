"use client";

import { RotateCcw, TriangleAlert } from "lucide-react";
import Link from "next/link";
import { Notice, btn } from "@/components/app-ui/kit";

export default function DashboardError({ unstable_retry }: { error: Error; unstable_retry: () => void }) {
  return (
    <Notice
      tone="wait"
      icon={TriangleAlert}
      title="تعذّر فتح هذه الصفحة"
      action={
        <>
          <button type="button" onClick={() => unstable_retry()} className={btn()}>
            <RotateCcw className="size-4.5" />
            حاول مرة أخرى
          </button>
          <Link href="/help" className={btn("outline")}>
            اطلب المساعدة
          </Link>
        </>
      }
    >
      المشكلة في الصفحة، وليست في الحماية. ما ركّبته على الأجهزة لم يتغيّر.
    </Notice>
  );
}
