"use client";

import H1 from "@/components/ui/H1";
import P from "@/components/ui/P";
import { vmc as staticVmc } from "@/data/static/about";
import { FaArrowAltCircleRight } from "react-icons/fa";
import { Link } from "@/i18n/navigation";
import { useTranslations } from "next-intl";

export default function About() {
  const t = useTranslations("About");

  const vmc = [
    {
      icon: staticVmc[0].icon,
      title: t("vmc.vision_title"),
      desc: t("vmc.vision_desc"),
    },
    {
      icon: staticVmc[1].icon,
      title: t("vmc.mission_title"),
      desc: t("vmc.mission_desc"),
    },
    {
      icon: staticVmc[2].icon,
      title: t("vmc.approach_title"),
      desc: t("vmc.approach_desc"),
    },
  ];

  return (
    <section
      className="relative flex min-h-screen w-full flex-col items-center justify-around gap-6 px-4 py-16 sm:px-16 overflow-hidden"
      id="about"
    >
      <div
        aria-hidden="true"
        className="pointer-events-none absolute top-0 left-1/2 -translate-x-1/2 w-[70%] h-96 z-0"
        style={{
          background:
            "radial-gradient(ellipse 60% 60% at 50% 0%, rgba(255,255,255,0.05), transparent 70%)",
        }}
      />
      <H1>{t("title")}</H1>

      <div className="flex flex-col items-center justify-center gap-4 text-center">
        <div className="max-w-3xl rounded-xl text-sm text-foreground md:text-base">
          <P variant="muted">
            <span className="text-primary font-semibold">DeverCrowd</span>
            {t("description_1")}
            <br />
            {t("description_2")}
          </P>
        </div>
      </div>

      <div className="flex w-full items-center justify-center">
        <div className="flex w-full max-w-6xl flex-col gap-4 md:flex-row">
          {vmc.map((item, i) => (
            <div
              key={i}
              className="group relative flex w-full flex-col items-center rounded-2xl border border-border bg-card/85 p-5 text-center transition-colors duration-200 hover:border-primary/30"
            >
              <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-full border border-border bg-muted/40 text-xl text-primary">
                {item.icon}
              </div>
              <h3 className="mb-1 text-lg font-semibold text-foreground">
                {item.title}
              </h3>
              <P variant="small">{item.desc}</P>
            </div>
          ))}
        </div>
      </div>

      <div className="flex justify-center">
        <Link
          href="/services"
          className="flex items-center gap-3 rounded-full border border-border bg-card/70 px-4 py-2 text-sm transition-colors duration-200 hover:border-primary/50"
        >
          <P variant="muted">{t("explore")}</P>
          <FaArrowAltCircleRight className="text-xl text-primary" />
        </Link>
      </div>
    </section>
  );
}
