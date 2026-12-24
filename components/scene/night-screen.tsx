import { City } from "@/components/scene/city";
import { Stars } from "@/components/scene/stars";

/** A whole screen under the night sky, for one short message: a lost page, a wait, a small error. */
export function NightScreen({ children, role }: { children: React.ReactNode; role?: "status" }) {
  return (
    <main role={role} className="relative flex min-h-dvh flex-col items-center overflow-hidden bg-linear-to-b from-brand-950 to-teal-800 px-5 pt-16 text-center text-white">
      <Stars className="inset-x-0 top-0 h-24 w-full opacity-80" />
      <div className="relative my-auto flex w-full flex-col items-center py-8">{children}</div>
      <City className="-mx-5 h-36 w-[calc(100%+2.5rem)] max-w-none shrink-0 sm:aspect-[1440/330] sm:h-auto" />
    </main>
  );
}
