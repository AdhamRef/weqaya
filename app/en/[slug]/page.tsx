import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { EnglishFaq, EnglishShell, GetAppEnglish } from "@/components/en/shell";
import { PageHero } from "@/components/scene/page-hero";
import { JsonLd } from "@/components/seo/json-ld";
import { englishPosts, getEnglishPost } from "@/lib/english";
import { SITE, blogPostingSchema, breadcrumbSchema, faqSchema, graph, pageMeta } from "@/lib/seo";

type Params = { params: Promise<{ slug: string }> };

export const dynamicParams = false;
export const generateStaticParams = () => englishPosts.map(({ slug }) => ({ slug }));

const date = (iso: string) => new Intl.DateTimeFormat("en-GB", { dateStyle: "long" }).format(new Date(iso));

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const post = getEnglishPost((await params).slug);
  if (!post) return {};
  return pageMeta({
    path: `/en/${post.slug}`,
    lang: "en",
    twin: post.arabic,
    title: post.title,
    description: post.description,
    keywords: post.keywords,
    article: { publishedAt: post.publishedAt, updatedAt: post.updatedAt, tags: post.tags },
  });
}

export default async function EnglishArticle({ params }: Params) {
  const post = getEnglishPost((await params).slug);
  if (!post) notFound();
  const path = `/en/${post.slug}`;

  return (
    <EnglishShell arabic={post.arabic}>
      <JsonLd
        data={graph(
          blogPostingSchema({ ...post, path, section: post.category, lang: "en", image: SITE.shareImage }),
          breadcrumbSchema([
            { name: "Weekaya", path: "/en" },
            { name: post.title, path },
          ]),
          ...(post.faq ? [faqSchema(post.faq)] : []),
        )}
      />
      <main>
        <article>
          <PageHero title={<span className="text-[2.125rem] sm:text-5xl sm:leading-snug">{post.title}</span>} lead={post.excerpt} className="max-w-3xl">
            <p className="mt-6 flex flex-wrap gap-x-5 font-bold text-mint-200">
              <time dateTime={post.updatedAt ?? post.publishedAt}>{date(post.updatedAt ?? post.publishedAt)}</time>
              <Link href="/en" className="hover:text-white">
                By the Weekaya team
              </Link>
            </p>
          </PageHero>

          <div className="mx-auto max-w-3xl px-4 py-8 sm:px-6 sm:py-12">
            {post.body}

            <aside className="mt-12 rounded-4xl bg-linear-to-b from-brand-950 to-teal-800 px-6 py-10 text-white sm:px-12">
              <h2 className="text-3xl font-bold leading-snug">Weekaya blocks porn on your phone, free</h2>
              <p className="mt-3 max-w-md leading-8 text-brand-100">For you and your children. The app is in Arabic.</p>
              <GetAppEnglish className="mt-7" />
            </aside>

            {post.faq && (
              <section className="mt-12">
                <h2 className="mb-3 text-3xl font-bold text-brand-800">Common questions</h2>
                <EnglishFaq items={post.faq} />
              </section>
            )}

            {post.sources && (
              <section className="mt-10 border-t border-border pt-6">
                <h2 className="text-xl font-bold text-brand-800">Sources</h2>
                <ul className="mt-3 space-y-2 text-[0.9375rem] leading-7">
                  {post.sources.map((s) => (
                    <li key={s.url}>
                      <a href={s.url} target="_blank" rel="noopener" className="font-bold text-teal-700 underline underline-offset-4 hover:text-teal-600">
                        {s.title}
                      </a>
                    </li>
                  ))}
                </ul>
              </section>
            )}
          </div>
        </article>
      </main>
    </EnglishShell>
  );
}
