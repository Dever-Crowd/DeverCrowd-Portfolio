import type { Metadata } from "next";
import { constructMetadata } from "@/lib/constructMetadata";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  return constructMetadata({
    title: locale === "ar" ? "أعمالنا" : "Our Work",
    description:
      locale === "ar"
        ? "استكشف مجموعة من المشاريع والمواقع والتطبيقات التي قمنا بتصميمها وتطويرها."
        : "Explore our portfolio of high-performing websites, mobile applications, and custom software solutions.",
    locale,
    path: "/works",
  });
}

export default function WorksLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex min-h-screen flex-col pt-24">
      <main className="flex-1">{children}</main>
    </div>
  );
}
