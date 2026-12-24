import { NightScreen } from "@/components/scene/night-screen";
import { ButtonLink } from "@/components/ui/button";
import { ShieldFace } from "@/components/ui/shield-face";

export default function NotFound() {
  return (
    <NightScreen>
      <ShieldFace mood="worried" className="h-28 w-auto" />
      <h1 className="mt-8 text-balance text-3xl font-extrabold leading-snug sm:text-5xl sm:leading-snug">بحثنا ولم نجد هذه الصفحة</h1>
      <p className="mt-3 max-w-md text-pretty text-lg leading-9 text-brand-100">ربما انتقلت أو لم تعد موجودة. لنعد معًا إلى البداية.</p>
      <ButtonLink href="/" size="lg" variant="mint" className="mt-8">
        العودة إلى الرئيسية
      </ButtonLink>
    </NightScreen>
  );
}
