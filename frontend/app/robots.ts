import type { MetadataRoute } from "next";

export default function robots(): MetadataRoute.Robots {
  const siteUrl = (
    process.env.NEXT_PUBLIC_SITE_URL || "https://www.devercrowd.com"
  ).replace(/\/$/, "");

  return {
    rules: [
      {
        userAgent: "*",
        allow: ["/", "/en/", "/ar/"],
        disallow: [
          "/admin",
          "/admin/",
          "/api/",
          "/login",
          "/en/login",
          "/ar/login",
          "/forgot-password",
          "/en/forgot-password",
          "/ar/forgot-password",
          "/reset-password",
          "/en/reset-password",
          "/ar/reset-password",
        ],
      },
    ],
    sitemap: `${siteUrl}/sitemap.xml`,
    host: siteUrl,
  };
}
