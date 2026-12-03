import type { Metadata } from "next";
import { constructMetadata } from "@/lib/constructMetadata";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  return constructMetadata({
    title: locale === "ar" ? "خدماتنا" : "Services",
    description:
      locale === "ar"
        ? "تصميم UI/UX، تطوير مواقع وتطبيقات موبايل، أمان سيبراني، ودعم تقني مستمر."
        : "UI/UX design, full-stack web & mobile engineering, security audits, and ongoing technical support.",
    locale,
    path: "/services",
  });
}

export default function ServicesLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <>{children}</>;
}
