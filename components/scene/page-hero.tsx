import { Stars } from "@/components/scene/stars";
import { cn } from "@/lib/utils";

/** The top of every public page: the home page's night sky, shorter. Use with `<SiteHeader night />`. */
export function PageHero({ title, lead, children, className }: { title: React.ReactNode; lead?: React.ReactNode; children?: React.ReactNode; className?: string }) {
  return (
    <section className="relative -mt-18 overflow-hidden bg-linear-to-b from-brand-950 to-teal-800 text-white">
      <Stars className="inset-x-0 top-0 h-28 w-full opacity-70 lg:inset-x-auto lg:end-0 lg:h-full lg:w-[36%] lg:opacity-90" />
      <div className={cn("animate-fade-up relative mx-auto max-w-6xl px-5 pb-16 pt-32 sm:px-6 sm:pb-24 sm:pt-44", className)}>
        <h1 className="max-w-3xl text-balance text-4xl font-extrabold leading-snug sm:text-6xl sm:leading-snug">{title}</h1>
        {lead && <p className="mt-5 max-w-2xl text-pretty text-lg leading-9 text-brand-100 sm:text-xl sm:leading-10">{lead}</p>}
        {children}
      </div>
    </section>
  );
}
