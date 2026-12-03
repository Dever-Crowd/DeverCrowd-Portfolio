import { Poppins, Cairo, JetBrains_Mono } from "next/font/google";
import "../globals.css";
import { Providers } from "@/components/shared/Providers";
import { MarketingShell } from "@/components/shared/MarketingShell";
import { NextIntlClientProvider } from 'next-intl';
import { getMessages } from 'next-intl/server';

const poppins = Poppins({
  subsets: ["latin"],
  weight: ["100","200","300","400","500","600","700"],
  variable: "--font-poppins",
  display: "swap",
});

const cairo = Cairo({
  subsets: ["arabic", "latin"],
  weight: ["200","300","400","500","600","700","800"],
  variable: "--font-cairo",
  display: "swap",
});

const jetbrainsMono = JetBrains_Mono({
  subsets: ["latin"],
  weight: ["400", "700"],
  variable: "--font-jetbrainsMono",
  display: "swap",
});

export const metadata = {
  metadataBase: new URL(
    process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000"
  ),
  title: {
    default: "DeverCrowd",
    template: "%s · DeverCrowd",
  },
  description:
    "DeverCrowd builds high-performing websites and mobile apps that solve real problems and grow your business.",

  openGraph: {
    type: "website",
    locale: "en_US",
    siteName: "DeverCrowd",
    title: "DeverCrowd — Digital products & web development",
    description:
      "Websites, mobile apps, and engineering support — built for performance and growth.",

    images: [
      {
        url: "https://www.devercrowd.com/og-image.png", // 👈 أهم سطر
        width: 1200,
        height: 630,
        alt: "DeverCrowd",
      },
    ],
  },

  twitter: {
    card: "summary_large_image",
    title: "DeverCrowd",
    description: "Digital products studio — web, mobile, and growth.",
    images: ["/og-image.png"], // 👈 مهم برضه
  },

  robots: {
    index: true,
    follow: true,
  },
};

export default async function RootLayout({ children, params }) {
  const { locale } = await params;
  const messages = await getMessages();
  const dir = locale === "ar" ? "rtl" : "ltr";
  const fontClass = `${poppins.variable} ${cairo.variable} ${jetbrainsMono.variable}`;
  const siteUrl = (
    process.env.NEXT_PUBLIC_SITE_URL || "https://www.devercrowd.com"
  ).replace(/\/$/, "");

  const jsonLd = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "Organization",
        "@id": `${siteUrl}/#organization`,
        name: "DeverCrowd",
        url: siteUrl,
        logo: `${siteUrl}/logo.png`,
        sameAs: [
          "https://github.com/DeverCrowd",
          "https://www.instagram.com/devercrowd/",
          "https://www.tiktok.com/@devercrowd.com",
          "https://www.facebook.com/profile.php?id=61577937253222",
          "https://www.linkedin.com/company/devercrowd/",
        ],
      },
      {
        "@type": "WebSite",
        "@id": `${siteUrl}/#website`,
        url: siteUrl,
        name: "DeverCrowd",
        publisher: { "@id": `${siteUrl}/#organization` },
        inLanguage: ["en", "ar"],
      },
    ],
  };

  return (
    <html lang={locale} dir={dir} suppressHydrationWarning>
      <body className={`${fontClass} min-h-screen font-sans text-foreground antialiased`}>
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
        />
        <NextIntlClientProvider messages={messages}>
          <Providers>
            <MarketingShell>{children}</MarketingShell>
          </Providers>
        </NextIntlClientProvider>
      </body>
    </html>
  );
}