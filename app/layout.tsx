import type { Metadata, Viewport } from "next";
import { Almarai, Poppins } from "next/font/google";
import "./globals.css";

const almarai = Almarai({
  variable: "--font-almarai",
  subsets: ["arabic"],
  weight: ["300", "400", "700", "800"],
  display: "swap",
});

const poppins = Poppins({
  variable: "--font-poppins",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  display: "swap",
});

const SITE_NAME = "وقاية";
const SITE_DESCRIPTION =
  "وقاية تحمي عائلتك من المحتوى الضار على الإنترنت بأبسط طريقة ممكنة. نفهم وضعك، نوصي بالحل الأمثل، ونرشدك خطوة بخطوة حتى تصبح محميًا.";

const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL || "https://weqaya.app";

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: {
    default: "وقاية — حماية عائلتك على الإنترنت بلا تعقيد",
    template: "%s | وقاية",
  },
  description: SITE_DESCRIPTION,
  applicationName: SITE_NAME,
  keywords: [
    "حجب المواقع الإباحية",
    "حماية الأطفال على الإنترنت",
    "DNS",
    "الرقابة الأبوية",
    "أمان العائلة الرقمي",
    "وقاية",
  ],
  authors: [{ name: SITE_NAME }],
  openGraph: {
    type: "website",
    locale: "ar_AR",
    siteName: SITE_NAME,
    title: "وقاية — حماية عائلتك على الإنترنت بلا تعقيد",
    description: SITE_DESCRIPTION,
  },
  twitter: {
    card: "summary_large_image",
    title: "وقاية — حماية عائلتك على الإنترنت بلا تعقيد",
    description: SITE_DESCRIPTION,
  },
  robots: { index: true, follow: true },
};

export const viewport: Viewport = {
  themeColor: "#2e5077",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html
      lang="ar"
      dir="rtl"
      data-scroll-behavior="smooth"
      className={`${almarai.variable} ${poppins.variable} h-full antialiased`}
    >
      <body className="min-h-full bg-background text-foreground">
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: JSON.stringify({
              "@context": "https://schema.org",
              "@type": "Organization",
              name: SITE_NAME,
              alternateName: "Weqaya",
              url: SITE_URL,
              description: SITE_DESCRIPTION,
            }),
          }}
        />
        {children}
      </body>
    </html>
  );
}
