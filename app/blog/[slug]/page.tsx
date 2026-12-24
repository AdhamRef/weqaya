import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import {
  ArrowLeft,
  Clock,
  CalendarDays,
  ChevronLeft,
  HelpCircle,
} from "lucide-react";
import { SiteHeader } from "@/components/site-header";
import { SiteFooter } from "@/components/site-footer";
import { PostCard } from "@/components/blog/post-card";
import { Prose } from "@/components/blog/prose";
import { JsonLd } from "@/components/seo/json-ld";
import { ButtonLink } from "@/components/ui/button";
import {
  getPost,
  getAllSlugs,
  getRelated,
  formatDate,
  ACCENT_STYLES,
} from "@/lib/blog";
import {
  absUrl,
  graph,
  blogPostingSchema,
  breadcrumbSchema,
  faqSchema,
} from "@/lib/seo";
import { cn } from "@/lib/utils";
import { ShieldFace } from "@/components/ui/shield-face";

type Params = { params: Promise<{ slug: string }> };

export function generateStaticParams() {
  return getAllSlugs().map((slug) => ({ slug }));
}

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const { slug } = await params;
  const post = getPost(slug);
  if (!post) return {};

  const url = absUrl(`/blog/${slug}`);
  return {
    title: post.title,
    description: post.description,
    keywords: post.keywords,
    alternates: { canonical: `/blog/${slug}` },
    openGraph: {
      type: "article",
      url,
      title: post.title,
      description: post.description,
      publishedTime: post.publishedAt,
      modifiedTime: post.updatedAt || post.publishedAt,
      authors: ["وقاية"],
      tags: post.tags,
    },
    twitter: {
      card: "summary_large_image",
      title: post.title,
      description: post.description,
    },
  };
}

export default async function BlogPostPage({ params }: Params) {
  const { slug } = await params;
  const post = getPost(slug);
  if (!post) notFound();

  const accent = ACCENT_STYLES[post.accent];
  const related = getRelated(slug, 3);

  const schemas: object[] = [
    blogPostingSchema({
      slug: post.slug,
      title: post.title,
      description: post.description,
      publishedAt: post.publishedAt,
      updatedAt: post.updatedAt,
      keywords: post.keywords,
      section: post.category,
    }),
    breadcrumbSchema([
      { name: "الرئيسية", path: "/" },
      { name: "المدوّنة", path: "/blog" },
      { name: post.title, path: `/blog/${post.slug}` },
    ]),
  ];
  if (post.faq?.length) schemas.push(faqSchema(post.faq));

  return (
    <>
      <JsonLd data={graph(...schemas)} />
      <SiteHeader />
      <main>
        <article>
          {/* ── Header ── */}
          <header className="relative overflow-hidden bg-aurora">
            <div className="pointer-events-none absolute inset-0 bg-grid" aria-hidden />
            <div className="relative mx-auto max-w-3xl px-4 pb-8 pt-6 sm:px-6 sm:pb-10 sm:pt-12">
              {/* Breadcrumb */}
              <nav
                aria-label="مسار التنقّل"
                className="flex items-center gap-1.5 text-sm font-bold text-ink-400"
              >
                <Link href="/" className="hover:text-brand-600">
                  الرئيسية
                </Link>
                <ChevronLeft className="size-4" />
                <Link href="/blog" className="hover:text-brand-600">
                  المدوّنة
                </Link>
              </nav>

              <span
                className={cn(
                  "mt-5 inline-flex items-center rounded-full px-3 py-1 text-xs font-extrabold sm:mt-6",
                  accent.chip,
                )}
              >
                {post.category}
              </span>
              <h1 className="mt-3 text-balance text-2xl font-extrabold leading-tight tracking-tight text-brand-800 sm:mt-4 sm:text-4xl">
                {post.title}
              </h1>
              <p className="mt-3 text-pretty text-base leading-7 text-ink-600 sm:mt-4 sm:text-lg sm:leading-8">
                {post.excerpt}
              </p>
              <div className="mt-6 flex flex-wrap items-center gap-x-5 gap-y-2 text-sm font-bold text-ink-400">
                <span className="inline-flex items-center gap-1.5">
                  <CalendarDays className="size-4" />
                  <time dateTime={post.publishedAt}>
                    {formatDate(post.publishedAt)}
                  </time>
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <Clock className="size-4" />
                  {post.readingMinutes} دقائق قراءة
                </span>
              </div>
            </div>
          </header>

          {/* ── Body ── */}
          <div className="mx-auto max-w-3xl px-4 py-8 sm:px-6 sm:py-12">
            <Prose>{post.body}</Prose>

            {/* Tags */}
            {post.tags.length > 0 && (
              <div className="mt-10 flex flex-wrap gap-2 border-t border-border pt-6">
                {post.tags.map((tag) => (
                  <span
                    key={tag}
                    className="rounded-full bg-surface-muted px-3 py-1 text-xs font-bold text-ink-500"
                  >
                    #{tag}
                  </span>
                ))}
              </div>
            )}

            {/* Inline CTA */}
            <div className="relative mt-8 overflow-hidden rounded-3xl bg-linear-to-br from-brand-600 to-teal-600 p-6 text-center text-white shadow-lift sm:mt-10 sm:p-9">
              <div className="pointer-events-none absolute inset-0 bg-aurora opacity-30" aria-hidden />
              <div className="relative">
                <ShieldFace mood="wink" className="mx-auto h-16 w-auto" />
                <h2 className="mt-3 text-2xl font-extrabold">
                  احمِ بيتك اليوم — مجانًا بالكامل
                </h2>
                <p className="mx-auto mt-2 max-w-md text-pretty leading-8 text-brand-100">
                  أجب عن أسئلة بسيطة، ونبني لك حمايةً مخصّصة تحجب ما يقلقك على كل
                  أجهزتك في أقل من ٣ دقائق.
                </p>
                <div className="mt-6 flex justify-center">
                  <ButtonLink
                    href="/start"
                    size="lg"
                    variant="secondary"
                    className="group bg-white text-brand-700 hover:bg-mint-500 hover:text-white"
                  >
                    ابدأ الحماية الآن
                    <ArrowLeft className="size-5 transition-transform group-hover:-translate-x-1" />
                  </ButtonLink>
                </div>
              </div>
            </div>

            {/* FAQ */}
            {post.faq?.length ? (
              <section className="mt-10 sm:mt-12">
                <div className="mb-5 flex items-center gap-2.5">
                  <span className="flex size-9 items-center justify-center rounded-xl bg-brand-50 text-brand-500">
                    <HelpCircle className="size-5" />
                  </span>
                  <h2 className="text-xl font-extrabold text-brand-800">
                    أسئلة شائعة
                  </h2>
                </div>
                <div className="divide-y divide-border overflow-hidden rounded-2xl border border-border bg-white shadow-soft">
                  {post.faq.map((item) => (
                    <details key={item.q} className="group">
                      <summary className="flex cursor-pointer items-center justify-between gap-4 px-6 py-5 text-right font-bold text-brand-800 transition-colors hover:bg-brand-50/50">
                        {item.q}
                        <ChevronLeft className="size-5 shrink-0 text-teal-500 transition-transform duration-300 group-open:-rotate-90" />
                      </summary>
                      <p className="px-6 pb-6 leading-8 text-ink-600">{item.a}</p>
                    </details>
                  ))}
                </div>
              </section>
            ) : null}
          </div>
        </article>

        {/* ── Related ── */}
        {related.length > 0 && (
          <section className="border-t border-border bg-surface-muted py-10 sm:py-16">
            <div className="mx-auto max-w-6xl px-4 sm:px-6">
              <h2 className="mb-6 text-xl font-extrabold text-brand-800 sm:mb-8 sm:text-2xl">
                اقرأ أيضًا
              </h2>
              <div className="grid gap-4 sm:gap-6 md:grid-cols-2 lg:grid-cols-3">
                {related.map((p) => (
                  <PostCard key={p.slug} post={p} />
                ))}
              </div>
            </div>
          </section>
        )}
      </main>
      <SiteFooter />
    </>
  );
}
