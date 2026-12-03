import type { Metadata } from "next";
import { constructMetadata } from "@/lib/constructMetadata";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  return constructMetadata({
    title: locale === "ar" ? "تواصل معنا" : "Contact Us",
    description:
      locale === "ar"
        ? "تواصل مع فريق DeverCrowd لبدء مشروعك الرقمي القادم."
        : "Get in touch with DeverCrowd to talk about your next big idea.",
    locale,
    path: "/contact",
  });
}

export default function ContactLayout({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}
