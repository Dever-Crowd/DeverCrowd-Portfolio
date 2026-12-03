"use client";

import { Link } from "@/i18n/navigation";
import { FaEnvelope, FaQuestionCircle } from "react-icons/fa";
import { motion } from "motion/react";
import { useTranslations } from "next-intl";
import LightRaysCSS from "@/components/shared/LightRaysCSS";
import CountUp from "@/components/ui/CountUp";
import P from "@/components/ui/P";
import { useHeroStats, DEFAULT_HERO_STATS } from "@/hooks/useStats";

interface Stat {
  to: number;
  label: string;
}

const Hero = () => {
  const t = useTranslations("Hero");
  const { data: heroStats = DEFAULT_HERO_STATS } = useHeroStats();
  const stats: Stat[] = [
    { to: heroStats.projects, label: "Projects" },
    { to: heroStats.customers, label: "Customers" },
    { to: heroStats.yrsExp, label: "YrsExp" },
    { to: heroStats.industries, label: "Industries" },
  ];

  return (
    <section
      id="hero"
      className="relative flex justify-center items-center w-full min-h-screen overflow-hidden px-4 sm:px-16 pt-24"
    >
      <div className="absolute inset-0 z-0 pointer-events-none">
        <LightRaysCSS opacity={0.42} />
      </div>

      <div className="relative z-10 flex flex-col items-center justify-center w-full gap-8">
        <h1
          className="font-extrabold text-center leading-tight text-foreground"
          style={{ fontSize: "clamp(28px, 5vw, 52px)" }}
        >
          {t("title_start")}{" "}
          <span className="gradient-text">{t("highlight")}</span>{" "}
          {t("title_end")}
        </h1>

        <P variant="muted" className="text-center max-w-2xl">
          {t("description")}
        </P>

        <div
          className="w-full max-w-lg h-px"
          style={{
            background:
              "linear-gradient(90deg, transparent, var(--primary), var(--accent), transparent)",
          }}
        />

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 w-full max-w-lg">
          {stats.map(({ to, label }) => (
            <motion.div
              key={label}
              whileHover={{
                y: -4,
                borderColor: "color-mix(in srgb, var(--primary) 50%, transparent)",
              }}
              transition={{ duration: 0.2, ease: "easeOut" }}
              className="flex flex-col items-center justify-center gap-1 p-4 rounded-full bg-card border border-border"
            >
              <div className="flex items-end gap-0.5 leading-none">
                <CountUp
                  from={0}
                  to={to}
                  duration={1.2}
                  separator=","
                  className="text-2xl sm:text-3xl font-bold text-primary"
                />
                <span className="text-xs font-semibold mb-1 text-secondary">
                  +
                </span>
              </div>
              <span className="text-[10px] uppercase tracking-widest text-muted-foreground">
                {t(`stats.${label}` as any) || label}
              </span>
            </motion.div>
          ))}
        </div>

        <div className="flex items-center gap-4 flex-wrap justify-center">
          <Link
            href="/contact"
            className="flex items-center gap-2 px-6 py-2.5 rounded-full text-sm font-semibold bg-primary text-primary-foreground shadow-[0_0_20px_color-mix(in_srgb,var(--primary)_35%,transparent)] transition-[transform,background-color] duration-200 hover:-translate-y-0.5 hover:bg-accent"
          >
            <FaEnvelope />
            {t("cta_primary")}
          </Link>

          <Link
            href="/works"
            className="flex items-center gap-2 px-6 py-2.5 rounded-full text-sm font-medium border border-border text-foreground transition-colors duration-200 hover:border-accent/60 hover:text-accent"
          >
            <FaQuestionCircle />
            {t("cta_secondary")}
          </Link>
        </div>
      </div>
    </section>
  );
};

export default Hero;
