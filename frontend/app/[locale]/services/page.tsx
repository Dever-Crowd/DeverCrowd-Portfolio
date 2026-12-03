"use client";

import dynamic from "next/dynamic";
import { FaArrowAltCircleRight } from "react-icons/fa";
import { useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import { useLenis } from "@/hooks/useLenis";
import { services } from "@/data/static/services";
import ServiceSection from "./ServiceSection";

const DesignBg = dynamic(() => import("./backgrounds/DesignBg"), { ssr: false });
const DevBg = dynamic(() => import("./backgrounds/DevBg"), { ssr: false });
const SecurityBg = dynamic(() => import("./backgrounds/SecurityBg"), {
  ssr: false,
});
const SupportBg = dynamic(() => import("./backgrounds/SupportBg"), {
  ssr: false,
});

const backgroundComponents = [DesignBg, DevBg, SecurityBg, SupportBg];

export default function ServicesPage() {
  const t = useTranslations("Services");
  useLenis();

  return (
    <main className="w-full">
      {/* Hero — painted immediately at opacity: 1 for optimal FCP & LCP */}
      <section className="relative flex h-screen flex-col items-center justify-center overflow-hidden px-6 text-center">
        <div className="absolute inset-0 bg-gradient-to-b from-primary/5 via-transparent to-transparent" />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 opacity-30"
          style={{
            backgroundImage:
              "radial-gradient(circle at 50% 50%, rgba(56,101,248,0.15) 0%, transparent 60%)",
          }}
        />

        <p className="hero-slide-up mb-4 text-xs font-semibold uppercase tracking-[0.4em] text-primary/60">
          {t("subtitle")}
        </p>

        <h1 className="hero-slide-up text-6xl font-black tracking-tight md:text-8xl">
          {t("title_start")}{" "}
          <span className="gradient-text">{t("highlight")}</span>
        </h1>

        <p className="hero-slide-up mt-6 max-w-2xl text-lg text-muted-foreground">
          {t("description")}
        </p>

        <div className="hero-scroll-indicator absolute bottom-8 left-1/2 flex flex-col items-center gap-2">
          <div className="h-10 w-px bg-gradient-to-b from-transparent via-primary/40 to-transparent" />
        </div>
      </section>

      {/* Services */}
      {services.map((service, i) => {
        const { key, ...serviceProps } = service;
        return (
          <ServiceSection
            key={key}
            {...serviceProps}
            title={t(`items.${i}.title`)}
            subtitle={t(`items.${i}.subtitle`)}
            text={t(`items.${i}.text`)}
            points={[
              t(`items.${i}.points.0`),
              t(`items.${i}.points.1`),
              t(`items.${i}.points.2`),
              t(`items.${i}.points.3`),
            ]}
            index={i}
            BackgroundComponent={backgroundComponents[i]}
            isLast={i === services.length - 1}
          />
        );
      })}

      {/* CTA */}
      <section className="flex flex-col items-center justify-center gap-8 py-32 px-6 text-center">
        <h2 className="text-4xl font-black md:text-6xl">
          {t("cta_start")}{" "}
          <span className="gradient-text">{t("cta_highlight")}</span>
        </h2>

        <div className="flex flex-col items-center gap-4 sm:flex-row">
          <Link
            href="/contact"
            className="flex items-center gap-3 rounded-full px-8 py-3.5 text-sm font-semibold text-white transition-transform duration-300 hover:scale-105"
            style={{
              background:
                "linear-gradient(135deg, var(--primary), var(--accent))",
              boxShadow:
                "0 0 30px color-mix(in srgb, var(--primary) 30%, transparent)",
            }}
          >
            {t("cta_button")}
            <FaArrowAltCircleRight className="text-lg" />
          </Link>

          <Link
            href="/works"
            className="flex items-center gap-3 rounded-full border border-border bg-card/70 px-8 py-3.5 text-sm font-semibold text-foreground transition-colors duration-300 hover:border-primary/40"
          >
            {t("works_button")}
          </Link>
        </div>
      </section>

      <style jsx>{`
        .hero-slide-up {
          animation: dc-hero-rise 0.5s cubic-bezier(0.16, 1, 0.3, 1) both;
        }
        .hero-scroll-indicator {
          animation: dc-hero-bob 2s ease-in-out infinite;
        }
        @keyframes dc-hero-rise {
          from {
            transform: translate3d(0, 14px, 0);
          }
          to {
            transform: translate3d(0, 0, 0);
          }
        }
        @keyframes dc-hero-bob {
          0%,
          100% {
            transform: translate3d(-50%, 0, 0);
          }
          50% {
            transform: translate3d(-50%, 8px, 0);
          }
        }
        @media (prefers-reduced-motion: reduce) {
          .hero-slide-up,
          .hero-scroll-indicator {
            animation: none !important;
          }
        }
      `}</style>
    </main>
  );
}
