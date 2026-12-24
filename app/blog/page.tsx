import type { Metadata } from "next";
import { PageHero } from "@/components/scene/page-hero";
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

const TITLE = "مدوّنة وقاية: أدلّة الحماية الرقمية للأسرة";
const DESCRIPTION =
  "مقالات وأدلّة عملية عن حجب الإباحية والمحتوى الضار، وحماية الأطفال على الإنترنت، والوعي بأضرار الإباحية وطرق الوقاية والتعافي، بلغة بسيطة ومجانًا.";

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
      <SiteHeader night />
      <main>
        <PageHero title="اقرأ، ثم احمِ بيتك" lead="أدلة عملية وكلام هادئ عن حجب الإباحية، وحماية الأطفال، والتعافي منها. بلغة بسيطة." />

        {/* ── Posts ── */}
        <section className="mx-auto max-w-6xl px-5 py-14 sm:px-6 sm:py-24">
          {featured && (
            <div className="mb-16 sm:mb-24">
              <PostCard post={featured} featured />
            </div>
          )}
          <div className="grid gap-x-8 gap-y-14 md:grid-cols-2 lg:grid-cols-3">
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
