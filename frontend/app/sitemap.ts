import type { MetadataRoute } from "next";

const LOCALES = ["en", "ar"] as const;
const STATIC_ROUTES = [
  { path: "", changeFrequency: "weekly" as const, priority: 1.0 },
  { path: "/services", changeFrequency: "monthly" as const, priority: 0.9 },
  { path: "/works", changeFrequency: "weekly" as const, priority: 0.9 },
  { path: "/pricing", changeFrequency: "weekly" as const, priority: 0.85 },
  { path: "/blogs", changeFrequency: "daily" as const, priority: 0.85 },
  { path: "/contact", changeFrequency: "monthly" as const, priority: 0.8 },
];

async function fetchDynamicEntries(
  siteUrl: string
): Promise<MetadataRoute.Sitemap> {
  const backendUrl = (
    process.env.NEXT_PUBLIC_API_URL || "http://localhost:3001"
  ).replace(/\/$/, "");
  const entries: MetadataRoute.Sitemap = [];

  try {
    const [projectsRes, blogsRes] = await Promise.allSettled([
      fetch(`${backendUrl}/api/projects?limit=50`, { next: { revalidate: 600 } }),
      fetch(`${backendUrl}/api/blogs?limit=50`, { next: { revalidate: 600 } }),
    ]);

    if (projectsRes.status === "fulfilled" && projectsRes.value.ok) {
      const json = (await projectsRes.value.json()) as {
        data?: { projects?: Array<{ _id?: string; updatedAt?: string }> };
      };
      for (const proj of json.data?.projects ?? []) {
        if (!proj._id) continue;
        for (const locale of LOCALES) {
          entries.push({
            url: `${siteUrl}/${locale}/works/${proj._id}`,
            lastModified: proj.updatedAt ? new Date(proj.updatedAt) : new Date(),
            changeFrequency: "monthly",
            priority: 0.75,
          });
        }
      }
    }

    if (blogsRes.status === "fulfilled" && blogsRes.value.ok) {
      const json = (await blogsRes.value.json()) as {
        data?: { blogs?: Array<{ slug?: string; updatedAt?: string }> };
      };
      for (const blog of json.data?.blogs ?? []) {
        if (!blog.slug) continue;
        for (const locale of LOCALES) {
          entries.push({
            url: `${siteUrl}/${locale}/blogs/${blog.slug}`,
            lastModified: blog.updatedAt ? new Date(blog.updatedAt) : new Date(),
            changeFrequency: "weekly",
            priority: 0.75,
          });
        }
      }
    }
  } catch {
    // Graceful fallback: still return static sitemap routes
  }

  return entries;
}

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const siteUrl = (
    process.env.NEXT_PUBLIC_SITE_URL || "https://www.devercrowd.com"
  ).replace(/\/$/, "");

  const staticEntries: MetadataRoute.Sitemap = [];
  for (const route of STATIC_ROUTES) {
    for (const locale of LOCALES) {
      staticEntries.push({
        url: `${siteUrl}/${locale}${route.path}`,
        lastModified: new Date(),
        changeFrequency: route.changeFrequency,
        priority: route.priority,
        alternates: {
          languages: {
            en: `${siteUrl}/en${route.path}`,
            ar: `${siteUrl}/ar${route.path}`,
          },
        },
      });
    }
  }

  const dynamicEntries = await fetchDynamicEntries(siteUrl);
  return [...staticEntries, ...dynamicEntries];
}
