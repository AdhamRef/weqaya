import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "وقاية — حماية عائلتك على الإنترنت",
    short_name: "وقاية",
    description:
      "نحمي عائلتك من المحتوى الضار على الإنترنت بأبسط طريقة ممكنة.",
    start_url: "/",
    display: "standalone",
    background_color: "#ffffff",
    theme_color: "#2e5077",
    lang: "ar",
    dir: "rtl",
    icons: [
      { src: "/icon.svg", sizes: "any", type: "image/svg+xml" },
      { src: "/icon.png", sizes: "512x512", type: "image/png" },
    ],
  };
}
