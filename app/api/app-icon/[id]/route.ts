import { logoSource } from "@/lib/nextdns";

/*
  GET /api/app-icon/:id  →  the app's own logo

  For the tiles in the app and on the website. Served from here, not straight from the
  icon service, so nobody's phone tells a third party which apps they are blocking.
*/

const MONTH = 30 * 24 * 3600;
const MAX_BYTES = 200_000;

export async function GET(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const source = logoSource((await params).id);
  if (!source) return new Response(null, { status: 404 });
  try {
    const res = await fetch(source, {
      next: { revalidate: MONTH },
      signal: AbortSignal.timeout(8_000),
    });
    const type = res.headers.get("content-type") ?? "";
    const image = res.ok && /^image\/(png|jpeg|webp|gif)$/.test(type) ? await res.arrayBuffer() : null;
    if (!image || image.byteLength === 0 || image.byteLength > MAX_BYTES) return missing();
    return new Response(image, {
      headers: {
        "Content-Type": type,
        "X-Content-Type-Options": "nosniff",
        "Cache-Control": `public, max-age=${MONTH}, s-maxage=${MONTH}, stale-while-revalidate=${MONTH}`,
      },
    });
  } catch (err) {
    console.error("app icon failed:", err);
    return missing();
  }
}

/** Not there right now: the tile shows the name alone, and asks again later. */
const missing = () => new Response(null, { status: 502, headers: { "Cache-Control": "no-store" } });
