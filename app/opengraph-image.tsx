import { OG_SIZE, OG_CONTENT_TYPE, staticImageOg } from "@/lib/og-image";

export const alt = "وقاية — احمِ نفسك وأهلك من الإباحية والمحتوى الضار، مجانًا";
export const size = OG_SIZE;
export const contentType = OG_CONTENT_TYPE;

// The chosen share image (place it in /public). Swap this filename to change the
// card. Falls back to the generated brand card if the file isn't present...
const SHARE_IMAGE = "/hero-screenshot.jpg";

export default async function Image() {
  return staticImageOg(SHARE_IMAGE, {
    title: "احمِ نفسك وأهلك من الإباحية والمحتوى الضار",
    tagline: "تختار ما يُحجب، نجهّزه لك في ثوانٍ، وتتحكّم به متى شئت.",
    chips: ["مجانية ١٠٠٪", "على كل أجهزتك", "تتحكّم بها وتعدّلها"],
  });
}
