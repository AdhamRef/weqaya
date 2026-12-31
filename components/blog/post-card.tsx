import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { DawnRoom, NightRoom, SleepingHouse, StudyRoom } from "@/components/scene/rooms";
import { formatDate, type BlogPost } from "@/lib/blog";
import { cn } from "@/lib/utils";

/** The night's pictures, matched to what each article is about. New articles get the dawn. */
const ART: Record<string, () => React.ReactNode> = {
  "how-to-block-porn-sites": SleepingHouse,
  "protect-children-from-pornography": StudyRoom,
  "harms-of-pornography": NightRoom,
  "block-porn-on-android": NightRoom,
  "block-porn-on-iphone": StudyRoom,
  "block-porn-on-router": SleepingHouse,
  "my-child-saw-porn": StudyRoom,
};

/** A blog post preview card used on the index and in "related posts". */
export function PostCard({ post, featured = false }: { post: BlogPost; featured?: boolean }) {
  const Art = ART[post.slug] ?? DawnRoom;
  return (
    <Link href={`/blog/${post.slug}`} className={cn("group flex h-full flex-col", featured && "gap-x-12 md:grid md:grid-cols-2 md:items-center")}>
      <div className="overflow-hidden rounded-4xl shadow-card transition-shadow duration-300 group-hover:shadow-lift">
        <div className="transition-transform duration-700 ease-out group-hover:scale-[1.03]">
          <Art />
        </div>
      </div>
      <div className={cn("flex flex-1 flex-col pt-5", featured && "md:pt-0")}>
        <p className="font-bold text-teal-700">{post.category}</p>
        <h2
          className={cn(
            "mt-1.5 text-pretty font-extrabold leading-snug text-brand-800 transition-colors group-hover:text-teal-700",
            featured ? "text-3xl leading-snug sm:text-[2.5rem] sm:leading-snug" : "text-[1.375rem] leading-9",
          )}
        >
          {post.title}
        </h2>
        <p className={cn("mt-3 line-clamp-3 text-pretty leading-8 text-ink-600", featured && "text-lg leading-9")}>{post.excerpt}</p>
        <p className="mt-4 flex items-center gap-2 text-[0.9375rem] font-bold text-ink-500">
          <time dateTime={post.publishedAt}>{formatDate(post.publishedAt)}</time>
          <ArrowLeft className="ms-auto size-5 text-teal-600 transition-transform group-hover:-translate-x-1.5" />
        </p>
      </div>
    </Link>
  );
}
