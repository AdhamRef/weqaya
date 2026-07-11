import type { Metadata } from "next";
import { Sparkles } from "lucide-react";
import { SiteHeader } from "@/components/site-header";
import { SiteFooter } from "@/components/site-footer";
import { PostCard } from "@/components/blog/post-card";
import { JsonLd } from "@/components/seo/json-ld";
import { posts } from "@/lib/blog";
import {
  SITE,
  absUrl,
  graph,
  breadcrumbSchema,
  blogPostingSchema,
} from "@/lib/seo";

const TITLE = "مدوّنة وقاية — أدلّة الحماية الرقمية للأسرة";
const DESCRIPTION =
  "مقالات وأدلّة عملية عن حجب الإباحية والمحتوى الضار، وحماية الأطفال على الإنترنت، والوعي بأضرار الإباحية وطرق الوقاية والتعافي — بلغة بسيطة ومجانًا.";

export const metadata: Metadata = {
  title: TITLE,
  description: DESCRIPTION,
  keywords: [
    "مدونة حماية الأسرة",
    "حجب الإباحية",
    "حماية الأطفال على الإنترنت",
    "أضرار الإباحية",
    "الرقابة الأبوية",
  ],
  alternates: { canonical: "/blog" },
  openGraph: {
    type: "website",
    url: absUrl("/blog"),
    title: TITLE,
    description: DESCRIPTION,
  },
  twitter: { card: "summary_large_image", title: TITLE, description: DESCRIPTION },
};

export default function BlogIndexPage() {
  const [featured, ...rest] = posts;

  const blogSchema = {
    "@type": "Blog",
    "@id": `${absUrl("/blog")}#blog`,
    url: absUrl("/blog"),
    name: TITLE,
    description: DESCRIPTION,
    inLanguage: SITE.lang,
    blogPost: posts.map((p) =>
      blogPostingSchema({
        slug: p.slug,
        title: p.title,
        description: p.description,
        publishedAt: p.publishedAt,
        updatedAt: p.updatedAt,
        keywords: p.keywords,
        section: p.category,
      }),
    ),
  };

  return (
    <>
      <JsonLd
        data={graph(
          blogSchema,
          breadcrumbSchema([
            { name: "الرئيسية", path: "/" },
            { name: "المدوّنة", path: "/blog" },
          ]),
        )}
      />
      <SiteHeader />
      <main>
        {/* ── Hero ── */}
        <section className="relative overflow-hidden bg-aurora">
          <div className="pointer-events-none absolute inset-0 bg-grid" aria-hidden />
          <div className="relative mx-auto max-w-6xl px-4 py-12 text-center sm:px-6 sm:py-20">
            <span className="inline-flex items-center gap-2 rounded-full border border-brand-100 bg-white/70 px-4 py-1.5 text-sm font-bold text-brand-600 shadow-soft">
              <Sparkles className="size-4 text-teal-400" />
              مدوّنة وقاية
            </span>
            <h1 className="mx-auto mt-5 max-w-3xl text-balance text-3xl font-extrabold leading-tight tracking-tight text-brand-800 sm:mt-6 sm:text-5xl">
              أدلّةٌ عملية لحماية بيتك
              <span className="text-gradient"> من المحتوى الضار</span>
            </h1>
            <p className="mx-auto mt-4 max-w-2xl text-pretty text-base leading-7 text-ink-600 sm:mt-5 sm:text-lg sm:leading-8">
              {DESCRIPTION}
            </p>
          </div>
        </section>

        {/* ── Posts ── */}
        <section className="mx-auto max-w-6xl px-4 py-10 sm:px-6 sm:py-16">
          {featured && (
            <div className="mb-6 sm:mb-8">
              <PostCard post={featured} featured />
            </div>
          )}
          <div className="grid gap-4 sm:gap-6 md:grid-cols-2 lg:grid-cols-3">
            {rest.map((post) => (
              <PostCard key={post.slug} post={post} />
            ))}
          </div>
        </section>
      </main>
      <SiteFooter />
    </>
  );
}
