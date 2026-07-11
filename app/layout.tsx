import type { Metadata, Viewport } from "next";
import { Almarai, Poppins } from "next/font/google";
import "./globals.css";
import { Toaster } from "@/components/ui/toast";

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
  "وقاية تبني لك حصن حماية خاصًا بك ولأهلك ضد الإباحية والمحتوى الضار — تختار ما يُحجب، نجهّزه لك في ثوانٍ، وتتحكّم به وتعدّله في أي وقت. على كل أجهزتك، ومجانًا بالكامل.";

const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL || "https://weqaya.app";

const SITE_TITLE = "وقاية — احمِ نفسك وأهلك من الإباحية والمحتوى الضار، مجانًا";

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: {
    default: SITE_TITLE,
    template: "%s | وقاية",
  },
  description: SITE_DESCRIPTION,
  applicationName: SITE_NAME,
  keywords: [
    "حجب المواقع الإباحية",
    "حماية الأطفال على الإنترنت",
    "حماية العائلة من الإباحية",
    "الرقابة الأبوية",
    "حجب المحتوى الضار",
    "أمان العائلة الرقمي",
    "وقاية",
  ],
  authors: [{ name: SITE_NAME }],
  openGraph: {
    type: "website",
    locale: "ar_AR",
    siteName: SITE_NAME,
    title: SITE_TITLE,
    description: SITE_DESCRIPTION,
  },
  twitter: {
    card: "summary_large_image",
    title: SITE_TITLE,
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
        <Toaster />
      </body>
    </html>
  );
}
