"use client";

import { useTranslations } from "next-intl";

export default function WorksHero() {
  const t = useTranslations("Works");

  return (
    <div className="relative flex h-[50vh] min-h-[320px] items-center justify-center overflow-hidden">
      <div className="pointer-events-none absolute inset-0">
        <div className="absolute inset-0 bg-gradient-to-br from-primary/20 via-transparent to-accent/10" />
        <div
          className="absolute inset-0"
          style={{
            backgroundImage:
              "radial-gradient(circle at 20% 50%, rgba(56,101,248,0.15) 0%, transparent 50%), radial-gradient(circle at 80% 50%, rgba(146,56,248,0.1) 0%, transparent 50%)",
          }}
        />
      </div>

      <div className="relative z-10 text-center px-4">
        <h1 className="works-hero-rise text-5xl font-extrabold tracking-tight md:text-7xl">
          {t("title_start")}{" "}
          <span className="gradient-text">{t("highlight")}</span>
        </h1>
        <p className="works-hero-rise mt-4 text-base text-muted-foreground max-w-xl mx-auto">
          {t("description")}
        </p>
      </div>

      <style jsx>{`
        .works-hero-rise {
          animation: dc-works-rise 0.45s cubic-bezier(0.16, 1, 0.3, 1) both;
        }
        @keyframes dc-works-rise {
          from {
            transform: translate3d(0, 12px, 0);
          }
          to {
            transform: translate3d(0, 0, 0);
          }
        }
        @media (prefers-reduced-motion: reduce) {
          .works-hero-rise {
            animation: none !important;
          }
        }
      `}</style>
    </div>
  );
}
