import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // There was an English home page for two days, and Google showed it to Arab readers.
  // The home page is Arabic only; the English articles under /en/ stay.
  async redirects() {
    return [{ source: "/en", destination: "/", permanent: true }];
  },
  // The Android app is served from public/. Explicit headers so every browser
  // saves it as an installable app instead of showing it as a file of bytes.
  async headers() {
    return [
      {
        source: "/weekaya.apk",
        headers: [
          { key: "Content-Type", value: "application/vnd.android.package-archive" },
          { key: "Content-Disposition", value: 'attachment; filename="Weekaya.apk"' },
          { key: "Cache-Control", value: "public, max-age=0, must-revalidate" },
        ],
      },
    ];
  },
};

export default nextConfig;
