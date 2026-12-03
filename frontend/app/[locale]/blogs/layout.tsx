import type { Metadata } from "next";
import { constructMetadata } from "@/lib/constructMetadata";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  return constructMetadata({
    title: locale === "ar" ? "المدونة" : "Blog",
    description:
      locale === "ar"
        ? "مقالات ودروس ورؤى تقنية من فريق DeverCrowd في تطوير الويب والموبايل."
        : "Insights, tutorials, and updates from the DeverCrowd team on web development, mobile apps, and digital growth.",
    locale,
    path: "/blogs",
  });
}

export default function BlogsLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex min-h-screen flex-col pt-24">
      <main className="flex-1">{children}</main>
    </div>
  );
}
