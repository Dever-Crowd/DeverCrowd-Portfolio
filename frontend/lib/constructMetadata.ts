import { Metadata } from "next";

export function constructMetadata({
  title = "DeverCrowd",
  description = "Digital products studio — web, mobile, and growth.",
  image = "/og-image.png",
  icons = "/favicon.ico",
  noIndex = false,
  locale = "en",
  path = "",
}: {
  title?: string;
  description?: string;
  image?: string;
  icons?: string;
  noIndex?: boolean;
  locale?: string;
  path?: string;
} = {}): Metadata {
  const safeLocale = locale === "ar" ? "ar" : "en";
  const normalizedPath = path
    ? path.startsWith("/")
      ? path
      : `/${path}`
    : "";

  return {
    title,
    description,
    openGraph: {
      title,
      description,
      images: [
        {
          url: image,
          width: 1200,
          height: 630,
          alt: title,
        },
      ],
      type: "website",
      siteName: "DeverCrowd",
      locale: safeLocale === "ar" ? "ar_EG" : "en_US",
      alternateLocale: safeLocale === "en" ? ["ar_EG"] : ["en_US"],
    },
    alternates: {
      canonical: `/${safeLocale}${normalizedPath}`,
      languages: {
        en: `/en${normalizedPath}`,
        ar: `/ar${normalizedPath}`,
        "x-default": `/en${normalizedPath}`,
      },
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
      images: [image],
    },
    icons,
    metadataBase: new URL(
      process.env.NEXT_PUBLIC_SITE_URL || "https://www.devercrowd.com"
    ),
    ...(noIndex && {
      robots: {
        index: false,
        follow: false,
      },
    }),
  };
}
