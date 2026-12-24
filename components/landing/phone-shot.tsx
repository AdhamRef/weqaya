import Image from "next/image";
import { cn } from "@/lib/utils";

/** A real screen of the app, in a phone. Pictures come from the app's own screen tests. */
export function PhoneShot({ src, alt, className, priority }: { src: string; alt: string; className?: string; priority?: boolean }) {
  return (
    <div className={cn("aspect-[9/18.6] w-64 shrink-0 rounded-[2.75rem] bg-brand-950 p-2 shadow-lift ring-1 ring-white/20", className)}>
      <Image src={src} alt={alt} width={560} height={1182} priority={priority} className="size-full rounded-[2.25rem] object-cover object-top" />
    </div>
  );
}
