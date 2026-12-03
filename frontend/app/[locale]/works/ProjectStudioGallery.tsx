"use client";

import { useCallback, useEffect, useState } from "react";
import Image from "next/image";
import { AnimatePresence, motion, type PanInfo } from "motion/react";
import {
  ChevronLeft,
  ChevronRight,
  Images,
  Maximize2,
  X,
} from "lucide-react";
import { useTranslations } from "next-intl";
import { cn } from "@/lib/utils";

interface ProjectStudioGalleryProps {
  images: string[];
  title: string;
}

const SWIPE_THRESHOLD_PX = 45;

const slideVariants = {
  enter: (direction: number) => ({
    x: direction >= 0 ? 56 : -56,
    opacity: 0,
    scale: 0.97,
  }),
  center: {
    x: 0,
    opacity: 1,
    scale: 1,
  },
  exit: (direction: number) => ({
    x: direction >= 0 ? -56 : 56,
    opacity: 0,
    scale: 0.97,
  }),
};

function isRemoteUrl(src: string): boolean {
  return typeof src === "string" && /^https?:\/\//i.test(src);
}

export default function ProjectStudioGallery({
  images,
  title,
}: ProjectStudioGalleryProps) {
  const t = useTranslations("Works");
  const safeImages = images.filter(Boolean);
  const total = safeImages.length;

  const [[activeIndex, direction], setSlide] = useState<[number, number]>([0, 1]);
  const [lightboxOpen, setLightboxOpen] = useState(false);

  const currentIndex = total > 0 ? ((activeIndex % total) + total) % total : 0;
  const hasMultiple = total > 1;

  const goTo = useCallback(
    (nextIdx: number, dir?: number) => {
      if (total <= 1) return;
      const normalized = ((nextIdx % total) + total) % total;
      const computedDir = dir ?? (nextIdx > currentIndex ? 1 : -1);
      setSlide([normalized, computedDir]);
    },
    [currentIndex, total],
  );

  const goPrev = useCallback(() => goTo(currentIndex - 1, -1), [currentIndex, goTo]);
  const goNext = useCallback(() => goTo(currentIndex + 1, 1), [currentIndex, goTo]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === "INPUT" ||
          target.tagName === "TEXTAREA" ||
          target.isContentEditable)
      ) {
        return;
      }

      if (e.key === "ArrowLeft") {
        goPrev();
      } else if (e.key === "ArrowRight") {
        goNext();
      } else if (e.key === "Escape" && lightboxOpen) {
        setLightboxOpen(false);
      }
    };

    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [goNext, goPrev, lightboxOpen]);

  const handleDragEnd = (
    _event: MouseEvent | TouchEvent | PointerEvent,
    info: PanInfo,
  ) => {
    if (!hasMultiple) return;
    if (info.offset.x <= -SWIPE_THRESHOLD_PX || info.velocity.x < -300) {
      goNext();
    } else if (info.offset.x >= SWIPE_THRESHOLD_PX || info.velocity.x > 300) {
      goPrev();
    }
  };

  if (total === 0) return null;

  const prevIndex = (currentIndex - 1 + total) % total;
  const nextIndex = (currentIndex + 1) % total;
  const activeSrc = safeImages[currentIndex];

  return (
    <>
      <section
        dir="ltr"
        aria-label={t("studio_label")}
        className="relative overflow-hidden rounded-3xl border border-border bg-gradient-to-b from-card via-section to-card p-3 shadow-2xl sm:p-5"
      >
        {/* Ambient Studio Spotlight */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 opacity-70"
          style={{
            background:
              "radial-gradient(ellipse 70% 55% at 50% 42%, rgba(168, 188, 168, 0.14), transparent 72%)",
          }}
        />

        {/* Studio Top Bar */}
        <div className="relative z-10 mb-3 flex items-center justify-between gap-3 px-1">
          <div className="inline-flex items-center gap-2 rounded-full border border-border bg-background/70 px-3 py-1 text-xs font-medium text-muted-foreground backdrop-blur-md">
            <Images className="h-3.5 w-3.5 text-primary" />
            <span>{t("studio_label")}</span>
            {hasMultiple && (
              <span className="border-l border-border pl-2 font-mono text-foreground">
                {String(currentIndex + 1).padStart(2, "0")} /{" "}
                {String(total).padStart(2, "0")}
              </span>
            )}
          </div>

          <button
            type="button"
            onClick={() => setLightboxOpen(true)}
            aria-label={t("zoom_image")}
            className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-border bg-background/70 text-muted-foreground backdrop-blur-md transition hover:border-primary/40 hover:text-foreground"
          >
            <Maximize2 className="h-3.5 w-3.5" />
          </button>
        </div>

        {/* Main Studio Stage */}
        <div className="relative z-10 flex h-[320px] items-center justify-center gap-4 sm:h-[440px] md:h-[500px]">
          {/* Left Side Studio Peek (desktop, multi-image) */}
          {hasMultiple && total >= 3 && (
            <button
              type="button"
              onClick={goPrev}
              aria-label={t("prev_image")}
              className="group/peek relative hidden h-[68%] w-36 shrink-0 overflow-hidden rounded-2xl border border-border/60 bg-background/40 opacity-45 shadow-lg transition duration-300 hover:scale-[1.02] hover:opacity-75 lg:block xl:w-44"
            >
              <Image
                src={safeImages[prevIndex]}
                alt={`${title} ${prevIndex + 1}`}
                fill
                className="object-contain p-2 transition duration-300 group-hover/peek:scale-[1.03]"
                sizes="180px"
                unoptimized={isRemoteUrl(safeImages[prevIndex])}
              />
              <div className="absolute inset-0 bg-gradient-to-r from-background/50 to-transparent" />
            </button>
          )}

          {/* Active Centered Studio Frame */}
          <div className="relative flex h-full w-full flex-1 items-center justify-center overflow-hidden rounded-2xl border border-border/80 bg-black/15 shadow-inner backdrop-blur-sm dark:bg-black/35">
            <AnimatePresence initial={false} custom={direction} mode="wait">
              <motion.div
                key={`${activeSrc}-${currentIndex}`}
                custom={direction}
                variants={slideVariants}
                initial="enter"
                animate="center"
                exit="exit"
                transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
                drag={hasMultiple ? "x" : false}
                dragConstraints={{ left: 0, right: 0 }}
                dragElastic={0.22}
                onDragEnd={handleDragEnd}
                onClick={() => setLightboxOpen(true)}
                className={cn(
                  "relative h-full w-full cursor-zoom-in select-none p-2 sm:p-4",
                  hasMultiple && "active:cursor-grabbing",
                )}
              >
                <div className="relative h-full w-full">
                  <Image
                    src={activeSrc}
                    alt={`${title} — ${currentIndex + 1}`}
                    fill
                    priority={currentIndex === 0}
                    className="object-contain drop-shadow-[0_18px_38px_rgba(0,0,0,0.45)]"
                    sizes="(max-width: 768px) 100vw, 900px"
                    unoptimized={isRemoteUrl(activeSrc)}
                  />
                </div>
              </motion.div>
            </AnimatePresence>

            {/* Left / Right Studio Arrows */}
            {hasMultiple && (
              <>
                <button
                  type="button"
                  onClick={goPrev}
                  aria-label={t("prev_image")}
                  className="absolute left-3 top-1/2 z-20 flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full border border-white/15 bg-black/50 text-white shadow-lg backdrop-blur-md transition hover:scale-105 hover:bg-black/75"
                >
                  <ChevronLeft className="h-5 w-5" />
                </button>
                <button
                  type="button"
                  onClick={goNext}
                  aria-label={t("next_image")}
                  className="absolute right-3 top-1/2 z-20 flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full border border-white/15 bg-black/50 text-white shadow-lg backdrop-blur-md transition hover:scale-105 hover:bg-black/75"
                >
                  <ChevronRight className="h-5 w-5" />
                </button>
              </>
            )}
          </div>

          {/* Right Side Studio Peek (desktop, multi-image) */}
          {hasMultiple && total >= 3 && (
            <button
              type="button"
              onClick={goNext}
              aria-label={t("next_image")}
              className="group/peek relative hidden h-[68%] w-36 shrink-0 overflow-hidden rounded-2xl border border-border/60 bg-background/40 opacity-45 shadow-lg transition duration-300 hover:scale-[1.02] hover:opacity-75 lg:block xl:w-44"
            >
              <Image
                src={safeImages[nextIndex]}
                alt={`${title} ${nextIndex + 1}`}
                fill
                className="object-contain p-2 transition duration-300 group-hover/peek:scale-[1.03]"
                sizes="180px"
                unoptimized={isRemoteUrl(safeImages[nextIndex])}
              />
              <div className="absolute inset-0 bg-gradient-to-l from-background/50 to-transparent" />
            </button>
          )}
        </div>

        {/* Studio Filmstrip (all project images together) */}
        {hasMultiple && (
          <div className="relative z-10 mt-4 flex items-center justify-start gap-2.5 overflow-x-auto pb-1 sm:justify-center">
            {safeImages.map((img, idx) => {
              const active = idx === currentIndex;
              return (
                <button
                  key={`${img}-${idx}`}
                  type="button"
                  onClick={() => goTo(idx, idx > currentIndex ? 1 : -1)}
                  aria-label={`${title} ${idx + 1}`}
                  aria-current={active ? "true" : undefined}
                  className={cn(
                    "relative h-16 w-24 shrink-0 overflow-hidden rounded-xl border bg-background/60 p-1 transition-all duration-200 sm:h-20 sm:w-28",
                    active
                      ? "border-primary opacity-100 ring-2 ring-primary/35 shadow-md"
                      : "border-border/70 opacity-55 hover:border-primary/40 hover:opacity-90",
                  )}
                >
                  <div className="relative h-full w-full">
                    <Image
                      src={img}
                      alt={`${title} thumbnail ${idx + 1}`}
                      fill
                      className="object-contain"
                      sizes="112px"
                      unoptimized={isRemoteUrl(img)}
                    />
                  </div>
                </button>
              );
            })}
          </div>
        )}
      </section>

      {/* Fullscreen Studio Lightbox */}
      <AnimatePresence>
        {lightboxOpen && (
          <motion.div
            dir="ltr"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setLightboxOpen(false)}
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/90 p-4 backdrop-blur-md sm:p-8"
          >
            <div
              onClick={(e) => e.stopPropagation()}
              className="relative flex h-full max-h-[88vh] w-full max-w-6xl flex-col items-center justify-center"
            >
              <div className="mb-3 flex w-full items-center justify-between text-white">
                <span className="rounded-full bg-white/10 px-3 py-1 font-mono text-xs backdrop-blur-sm">
                  {String(currentIndex + 1).padStart(2, "0")} /{" "}
                  {String(total).padStart(2, "0")}
                </span>
                <button
                  type="button"
                  onClick={() => setLightboxOpen(false)}
                  aria-label={t("close_preview")}
                  className="flex h-9 w-9 items-center justify-center rounded-full bg-white/10 text-white transition hover:bg-white/20"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>

              <div className="relative flex h-full w-full flex-1 items-center justify-center">
                <Image
                  src={activeSrc}
                  alt={`${title} — ${currentIndex + 1}`}
                  fill
                  className="object-contain"
                  sizes="100vw"
                  unoptimized={isRemoteUrl(activeSrc)}
                />

                {hasMultiple && (
                  <>
                    <button
                      type="button"
                      onClick={goPrev}
                      aria-label={t("prev_image")}
                      className="absolute left-2 top-1/2 flex h-11 w-11 -translate-y-1/2 items-center justify-center rounded-full bg-white/10 text-white backdrop-blur-md transition hover:bg-white/25 sm:left-4"
                    >
                      <ChevronLeft className="h-6 w-6" />
                    </button>
                    <button
                      type="button"
                      onClick={goNext}
                      aria-label={t("next_image")}
                      className="absolute right-2 top-1/2 flex h-11 w-11 -translate-y-1/2 items-center justify-center rounded-full bg-white/10 text-white backdrop-blur-md transition hover:bg-white/25 sm:right-4"
                    >
                      <ChevronRight className="h-6 w-6" />
                    </button>
                  </>
                )}
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
