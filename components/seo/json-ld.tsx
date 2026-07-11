/**
 * Renders a JSON-LD structured-data block. Search engines read this to build
 * rich results (breadcrumbs, FAQ accordions, app/price cards) around our pages.
 *
 * Pass a schema object from `lib/seo.ts` (or an already-built @graph document).
 */
export function JsonLd({ data }: { data: object }) {
  return (
    <script
      type="application/ld+json"
      // Content is our own, built server-side from static data — safe to inline.
      dangerouslySetInnerHTML={{ __html: JSON.stringify(data) }}
    />
  );
}
