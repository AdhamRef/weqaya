import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import {
  ChevronLeft,
} from "lucide-react";
import { SiteHeader } from "@/components/site-header";
import { SiteFooter } from "@/components/site-footer";
import { PostCard } from "@/components/blog/post-card";
import { Prose } from "@/components/blog/prose";
import { JsonLd } from "@/components/seo/json-ld";
import { GetApp } from "@/components/landing/get-app";
import { City } from "@/components/scene/city";
import { PageHero } from "@/components/scene/page-hero";
import {
  getPost,
  getAllSlugs,
  getRelated,
  formatDate,
} from "@/lib/blog";
import {
  graph,
  blogPostingSchema,
  breadcrumbSchema,
  faqSchema,
  pageMeta,
} from "@/lib/seo";

type Params = { params: Promise<{ slug: string }> };

export function generateStaticParams() {
  return getAllSlugs().map((slug) => ({ slug }));
}

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const { slug } = await params;
  const post = getPost(slug);
  if (!post) return {};

  return pageMeta({
    path: `/blog/${slug}`,
    title: post.title,
    description: post.description,
    keywords: post.keywords,
    twin: post.english,
    image: `/share/${slug}.jpg`,
    article: { publishedAt: post.publishedAt, updatedAt: post.updatedAt, tags: post.tags },
  });
}

export default async function BlogPostPage({ params }: Params) {
  const { slug } = await params;
  const post = getPost(slug);
  if (!post) notFound();

  const related = getRelated(slug, 3);

  const schemas: object[] = [
    blogPostingSchema({
      path: `/blog/${post.slug}`,
      title: post.title,
      description: post.description,
      publishedAt: post.publishedAt,
      updatedAt: post.updatedAt,
      keywords: post.keywords,
      section: post.category,
      sources: post.sources,
      image: `/share/${post.slug}.jpg`,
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
      <SiteHeader guest />
      <main>
        <article>
          <PageHero title={<span className="text-[2.125rem] sm:text-5xl sm:leading-snug">{post.title}</span>} lead={post.excerpt} className="max-w-3xl">
            <p className="mt-6 flex flex-wrap items-center gap-x-5 gap-y-1 font-bold text-mint-200">
              <span>
                {post.updatedAt ? "حُدّث في " : ""}
                <time dateTime={post.updatedAt ?? post.publishedAt}>{formatDate(post.updatedAt ?? post.publishedAt)}</time>
              </span>
              <Link href="/about" className="hover:text-white">
                كتبه فريق وقاية
              </Link>
              <span>قراءة {post.readingMinutes.toLocaleString("ar-EG")} دقائق</span>
            </p>
            <nav aria-label="مسار التنقّل" className="mt-3 flex items-center gap-1 text-[0.9375rem] font-bold text-brand-200">
              <Link href="/" className="inline-flex min-h-11 items-center hover:text-white">
                الرئيسية
              </Link>
              <ChevronLeft className="size-4" />
              <Link href="/blog" className="inline-flex min-h-11 items-center hover:text-white">
                المدوّنة
              </Link>
            </nav>
          </PageHero>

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

            <aside className="relative mt-12 overflow-hidden rounded-4xl bg-linear-to-b from-brand-950 to-teal-800 text-white sm:mt-16">
              <div className="px-6 pt-10 sm:px-12 sm:pt-14">
                <h2 className="text-balance text-3xl font-extrabold leading-snug sm:text-4xl sm:leading-snug">لا تترك الباب مفتوحًا الليلة</h2>
                <p className="mt-3 max-w-md text-pretty text-lg leading-9 text-brand-100">وقاية يحجب الإباحية على موبايلك وموبايلات أولادك، مجانًا.</p>
                <GetApp tone="night" className="mt-7" />
              </div>
              <City className="mt-8 h-32 sm:h-44" />
            </aside>

            {/* FAQ */}
            {post.faq?.length ? (
              <section className="mt-10 sm:mt-12">
                <h2 className="mb-3 text-3xl font-extrabold text-brand-800">أسئلة شائعة</h2>
                <div className="divide-y divide-ink-200">
                  {post.faq.map((item) => (
                    <details key={item.q} className="group">
                      <summary className="flex min-h-16 cursor-pointer items-center justify-between gap-4 py-4 text-start text-lg font-extrabold leading-8 text-brand-800 transition-colors hover:text-teal-700">
                        {item.q}
                        <ChevronLeft className="size-5 shrink-0 text-teal-500 transition-transform duration-300 group-open:-rotate-90" />
                      </summary>
                      <p className="pb-7 text-[1.0625rem] leading-9 text-ink-700">{item.a}</p>
                    </details>
                  ))}
                </div>
              </section>
            ) : null}

            {post.sources?.length ? (
              <section className="mt-10 border-t border-border pt-6">
                <h2 className="text-xl font-extrabold text-brand-800">المصادر</h2>
                <ul className="mt-3 space-y-2 text-[0.9375rem] leading-7">
                  {post.sources.map((s) => (
                    <li key={s.url}>
                      <a href={s.url} target="_blank" rel="noopener" className="font-bold text-teal-700 underline underline-offset-4 hover:text-teal-600">
                        <bdi>{s.title}</bdi>
                      </a>
                    </li>
                  ))}
                </ul>
              </section>
            ) : null}
          </div>
        </article>

        {/* ── Related ── */}
        {related.length > 0 && (
          <section className="bg-surface-muted py-16 sm:py-24">
            <div className="mx-auto max-w-6xl px-4 sm:px-6">
              <h2 className="mb-8 text-3xl font-extrabold text-brand-800 sm:mb-10 sm:text-4xl">
                اقرأ أيضًا
              </h2>
              <div className="grid gap-x-8 gap-y-14 md:grid-cols-2 lg:grid-cols-3">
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
