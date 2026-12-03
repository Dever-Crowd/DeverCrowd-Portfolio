import type { Metadata } from "next";
import { constructMetadata } from "@/lib/constructMetadata";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  return constructMetadata({
    title: locale === "ar" ? "الأسعار" : "Pricing",
    description:
      locale === "ar"
        ? "باقات وأسعار واضحة وشفافة لمشاريع الويب والموبايل والمتاجر بدون أي رسوم خفية."
        : "Simple, transparent pricing. Choose the service and plan that works for you with no hidden fees.",
    locale,
    path: "/pricing",
  });
}

export default function PricingLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex min-h-screen flex-col pt-8">
      <main className="flex-1">{children}</main>
    </div>
  );
}
