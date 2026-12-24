import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { ShieldFace } from "@/components/ui/shield-face";

export default function NotFound() {
  return (
    <div className="flex min-h-dvh flex-col items-center justify-center bg-aurora px-4 text-center">
      <ShieldFace mood="worried" className="h-32 w-auto" />
      <p className="mt-8 font-latin text-5xl font-extrabold text-brand-200">404</p>
      <h1 className="mt-2 text-2xl font-extrabold text-brand-800">
        بحثنا ولم نجد هذه الصفحة
      </h1>
      <p className="mt-3 max-w-md text-ink-600">
        ربما انتقلت الصفحة أو لم تعد موجودة. لنعُد بك إلى برّ الأمان.
      </p>
      <div className="mt-8">
        <Link
          href="/"
          className="group inline-flex items-center justify-center gap-2 rounded-full bg-brand-500 px-7 py-3 font-bold text-white shadow-soft transition-all hover:bg-brand-600 active:scale-[0.98]"
        >
          العودة للرئيسية
          <ArrowLeft className="size-5 transition-transform group-hover:-translate-x-1" />
        </Link>
      </div>
    </div>
  );
}
