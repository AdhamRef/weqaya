import Link from "next/link";
import { ArrowLeft, Clock, BookOpen } from "lucide-react";
import { ACCENT_STYLES, formatDate, type BlogPost } from "@/lib/blog";
import { cn } from "@/lib/utils";

/** A blog post preview card used on the index and in "related posts". */
export function PostCard({
  post,
  featured = false,
}: {
  post: BlogPost;
  featured?: boolean;
}) {
  const accent = ACCENT_STYLES[post.accent];
  return (
    <Link
      href={`/content/blog/${post.slug}`}
      className={cn(
        "group flex h-full flex-col overflow-hidden rounded-3xl border border-border bg-white shadow-soft transition-all duration-300 hover:-translate-y-1 hover:shadow-card",
        featured && "sm:flex-row",
      )}
    >
      {/* Accent header */}
      <div
        className={cn(
          "relative flex shrink-0 items-center justify-center overflow-hidden bg-linear-to-br p-6 text-white",
          accent.gradient,
          featured ? "sm:w-64" : "h-28",
        )}
      >
        <div className="pointer-events-none absolute -right-6 -top-8 size-24 rounded-full bg-white/15 blur-2xl" />
        <BookOpen
          className={cn(
            "relative opacity-90 transition-transform duration-300 group-hover:scale-110",
            featured ? "size-14" : "size-9",
          )}
        />
      </div>

      {/* Body */}
      <div className="flex flex-1 flex-col p-6">
        <span
          className={cn(
            "inline-flex w-fit items-center rounded-full px-2.5 py-1 text-[11px] font-extrabold",
            accent.chip,
          )}
        >
          {post.category}
        </span>
        <h3
          className={cn(
            "mt-3 font-extrabold leading-snug text-brand-800 transition-colors group-hover:text-brand-600",
            featured ? "text-2xl" : "text-lg",
          )}
        >
          {post.title}
        </h3>
        <p className="mt-2 line-clamp-3 flex-1 text-sm leading-7 text-ink-500">
          {post.excerpt}
        </p>
        <div className="mt-4 flex items-center justify-between gap-3 text-xs font-bold text-ink-400">
          <div className="flex items-center gap-3">
            <time dateTime={post.publishedAt}>{formatDate(post.publishedAt)}</time>
            <span className="inline-flex items-center gap-1">
              <Clock className="size-3.5" />
              {post.readingMinutes} د
            </span>
          </div>
          <span className="inline-flex items-center gap-1 text-brand-500 transition-transform group-hover:-translate-x-1">
            اقرأ
            <ArrowLeft className="size-4" />
          </span>
        </div>
      </div>
    </Link>
  );
}
