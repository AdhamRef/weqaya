/**
 * Shared Open Graph image renderer — the branded 1200×630 card shown when any
 * page is shared on social media or surfaced by search. A strong, consistent
 * share card lifts click-through, which feeds back into ranking.
 *
 * Arabic needs a real font inside `next/og` (the default satori font can't
 * shape it), so we fetch Almarai as a WOFF at request time and cache it. If the
 * fetch ever fails, we still render a valid card (the Latin wordmark carries it).
 *
 * Server-only: imported by the `opengraph-image` / `twitter-image` route files.
 */
import { ImageResponse } from "next/og";
import { SITE, absUrl } from "@/lib/seo";

export const OG_SIZE = { width: 1200, height: 630 };
export const OG_CONTENT_TYPE = "image/png";

/** Display host (no scheme) — single source of truth from SITE.url. */
const HOST = SITE.url.replace(/^https?:\/\//, "").replace(/\/$/, "");

const BRAND = "#2e5077";
const TEAL = "#326f76";
const MINT = "#a7ead5";
const MINT_SOFT = "#d2f5e9";

type FontWeight = 400 | 700 | 800;

async function loadFont(weight: FontWeight): Promise<ArrayBuffer | null> {
  const url = `https://cdn.jsdelivr.net/npm/@fontsource/almarai/files/almarai-arabic-${weight}-normal.woff`;
  try {
    const res = await fetch(url, { cache: "force-cache" });
    if (!res.ok) return null;
    return await res.arrayBuffer();
  } catch {
    return null;
  }
}

async function fonts() {
  const [regular, bold, black] = await Promise.all([
    loadFont(400),
    loadFont(700),
    loadFont(800),
  ]);
  const out: { name: string; data: ArrayBuffer; weight: FontWeight; style: "normal" }[] =
    [];
  if (regular) out.push({ name: "Almarai", data: regular, weight: 400, style: "normal" });
  if (bold) out.push({ name: "Almarai", data: bold, weight: 700, style: "normal" });
  if (black) out.push({ name: "Almarai", data: black, weight: 800, style: "normal" });
  return out;
}

/** The Weqaya shield-with-check mark, drawn as SVG (satori renders paths). */
function Shield({ size = 96, color = "#ffffff" }: { size?: number; color?: string }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <path
        d="M12 2l7 3v6c0 4.5-3 8.3-7 9.5C8 19.3 5 15.5 5 11V5l7-3z"
        fill={color}
        fillOpacity="0.16"
        stroke={color}
        strokeWidth="1.4"
      />
      <path
        d="M8.5 12.2l2.4 2.4 4.6-4.9"
        stroke={color}
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export interface OgOptions {
  /** Small label above the title (e.g. "مدوّنة وقاية"). */
  eyebrow?: string;
  /** Main headline (Arabic). */
  title: string;
  /** Supporting line under the title. */
  tagline?: string;
  /** Optional trust chips shown along the bottom (the home/hero card). */
  chips?: string[];
}

export async function weqayaOgImage({
  eyebrow,
  title,
  tagline,
  chips,
}: OgOptions): Promise<ImageResponse> {
  const fontData = await fonts();
  const fontFamily = fontData.length ? "Almarai" : "sans-serif";
  const bottomChips = chips && chips.length ? chips : ["مجاني بالكامل"];

  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          padding: "72px 80px",
          background: `linear-gradient(135deg, ${BRAND} 0%, ${TEAL} 100%)`,
          fontFamily,
          direction: "rtl",
          position: "relative",
        }}
      >
        {/* ambient glows */}
        <div
          style={{
            position: "absolute",
            top: -160,
            left: -120,
            width: 460,
            height: 460,
            borderRadius: 460,
            background: "rgba(167,234,213,0.20)",
            display: "flex",
          }}
        />
        <div
          style={{
            position: "absolute",
            bottom: -200,
            right: -120,
            width: 520,
            height: 520,
            borderRadius: 520,
            background: "rgba(76,160,168,0.28)",
            display: "flex",
          }}
        />

        {/* top bar: wordmark + host */}
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: 16 }}>
            <div
              style={{
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                width: 66,
                height: 66,
                borderRadius: 18,
                background: "rgba(255,255,255,0.12)",
                border: "1px solid rgba(255,255,255,0.25)",
              }}
            >
              <Shield size={40} />
            </div>
            <div style={{ display: "flex", flexDirection: "column" }}>
              <span
                style={{ fontSize: 34, fontWeight: 800, color: "#ffffff", lineHeight: 1 }}
              >
                وقاية
              </span>
              <span
                style={{ fontSize: 18, fontWeight: 400, color: MINT_SOFT, letterSpacing: 2 }}
              >
                WEQAYA
              </span>
            </div>
          </div>
          <span
            style={{ fontSize: 24, fontWeight: 700, color: MINT_SOFT, letterSpacing: 1 }}
          >
            {HOST}
          </span>
        </div>

        {/* middle: headline + logo medallion (mirrors the hero) */}
        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: 44,
            flex: 1,
            marginTop: 8,
          }}
        >
          <div
            style={{
              display: "flex",
              flexDirection: "column",
              flex: 1,
              alignItems: "flex-start",
            }}
          >
            {eyebrow ? (
              <span
                style={{
                  display: "flex",
                  fontSize: 26,
                  fontWeight: 700,
                  color: MINT,
                  marginBottom: 18,
                }}
              >
                {eyebrow}
              </span>
            ) : null}
            <span
              style={{
                fontSize: title.length > 46 ? 56 : 68,
                fontWeight: 800,
                color: "#ffffff",
                lineHeight: 1.25,
              }}
            >
              {title}
            </span>
            {tagline ? (
              <span
                style={{
                  display: "flex",
                  fontSize: 29,
                  fontWeight: 400,
                  color: MINT_SOFT,
                  marginTop: 22,
                  lineHeight: 1.5,
                }}
              >
                {tagline}
              </span>
            ) : null}
          </div>

          {/* Logo medallion */}
          <div
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              width: 244,
              height: 244,
              borderRadius: 56,
              background: "rgba(255,255,255,0.12)",
              border: "1px solid rgba(255,255,255,0.28)",
            }}
          >
            <div
              style={{
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                width: 178,
                height: 178,
                borderRadius: 44,
                background: "rgba(255,255,255,0.96)",
              }}
            >
              <Shield size={108} color={TEAL} />
            </div>
          </div>
        </div>

        {/* bottom: trust chips */}
        <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
          {bottomChips.map((c, i) => (
            <span
              key={i}
              style={{
                display: "flex",
                alignItems: "center",
                fontSize: 24,
                fontWeight: 700,
                color: "#ffffff",
                background: "rgba(255,255,255,0.14)",
                border: "1px solid rgba(255,255,255,0.25)",
                padding: "10px 22px",
                borderRadius: 999,
              }}
            >
              {c}
            </span>
          ))}
        </div>
      </div>
    ),
    { ...OG_SIZE, fonts: fontData.length ? fontData : undefined },
  );
}

function mimeFor(path: string): string {
  if (path.endsWith(".png")) return "image/png";
  if (path.endsWith(".webp")) return "image/webp";
  return "image/jpeg";
}

/**
 * Serve a chosen image (from /public) as the share card, fitted onto a 1200×630
 * brand frame so it's never awkwardly cropped by WhatsApp/Twitter. If the image
 * can't be fetched (e.g. not added yet), falls back to the generated hero card
 * so the share preview is never broken.
 */
export async function staticImageOg(
  imagePath: string,
  fallback: OgOptions,
): Promise<ImageResponse> {
  try {
    const res = await fetch(absUrl(imagePath), { cache: "force-cache" });
    if (res.ok) {
      const buf = await res.arrayBuffer();
      const dataUri = `data:${mimeFor(imagePath)};base64,${Buffer.from(buf).toString("base64")}`;
      return new ImageResponse(
        (
          <div
            style={{
              display: "flex",
              width: "100%",
              height: "100%",
              background: BRAND,
            }}
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={dataUri}
              alt=""
              width={OG_SIZE.width}
              height={OG_SIZE.height}
              style={{ width: "100%", height: "100%", objectFit: "cover" }}
            />
          </div>
        ),
        OG_SIZE,
      );
    }
  } catch {
    /* fall through to the generated card */
  }
  return weqayaOgImage(fallback);
}
