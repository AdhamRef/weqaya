import type { MetadataRoute } from "next";
import { SITE } from "@/lib/seo";

const base = SITE.url;

export default function robots(): MetadataRoute.Robots {
  return {
    // AI assistants (OAI-SearchBot, GPTBot, ClaudeBot, PerplexityBot…) are welcome under the same
    // rules. Never give one a group of its own: it would then ignore this list.
    rules: [
      {
        userAgent: "*",
        allow: "/",
        // Keep private/app + auth routes out of the index; they carry no SEO
        // value and shouldn't surface in search.
        disallow: [
          "/admin",
          "/dashboard",
          "/activate",
          "/login",
          "/register",
          "/api",
        ],
      },
    ],
    sitemap: `${base}/sitemap.xml`,
    host: base,
  };
}
