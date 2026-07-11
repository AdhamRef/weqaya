import { OG_SIZE, OG_CONTENT_TYPE, weqayaOgImage } from "@/lib/og-image";
import { getPost, getAllSlugs } from "@/lib/blog";

export const alt = "مدوّنة وقاية";
export const size = OG_SIZE;
export const contentType = OG_CONTENT_TYPE;

export function generateStaticParams() {
  return getAllSlugs().map((slug) => ({ slug }));
}

export default async function Image({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const post = getPost(slug);
  return weqayaOgImage({
    eyebrow: "مدوّنة وقاية",
    title: post?.title ?? "مدوّنة وقاية",
    tagline: post?.category,
  });
}
