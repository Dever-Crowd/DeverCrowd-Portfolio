"use client";

import { useEffect, useRef, useState, ComponentType, ReactNode } from "react";
import { ChevronDown } from "lucide-react";

interface ServiceSectionProps {
  title: string;
  subtitle: string;
  icon: ReactNode;
  text: string;
  accent: string;
  points: string[];
  bg: string;
  BackgroundComponent: ComponentType<{ paused?: boolean }>;
  index: number;
  isLast: boolean;
}

export default function ServiceSection({
  title,
  subtitle,
  icon,
  text,
  accent,
  points,
  bg,
  BackgroundComponent,
  index,
  isLast,
}: ServiceSectionProps) {
  const ref = useRef<HTMLElement>(null);
  const [hasEntered, setHasEntered] = useState(false);
  const [isNear, setIsNear] = useState(false);
  const [isActive, setIsActive] = useState(false);
  const isEven = index % 2 === 0;

  useEffect(() => {
    const el = ref.current;
    if (!el) return;

    const enterObserver = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setHasEntered(true);
          enterObserver.disconnect();
        }
      },
      { threshold: 0.15 }
    );

    const activeObserver = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setIsNear(true);
          setIsActive(true);
        } else {
          setIsActive(false);
        }
      },
      { rootMargin: "200px 0px" }
    );

    enterObserver.observe(el);
    activeObserver.observe(el);

    return () => {
      enterObserver.disconnect();
      activeObserver.disconnect();
    };
  }, []);

  const playState = isActive ? "running" : "paused";

  return (
    <section
      ref={ref}
      className="relative flex h-screen w-full items-center justify-center overflow-hidden"
    >
      {/* Background animation (mounted only when near viewport, paused when offscreen) */}
      <div className="absolute inset-0">
        {isNear ? <BackgroundComponent paused={!isActive} /> : null}
      </div>

      {/* Gradient overlay */}
      <div className="absolute inset-0" style={{ background: bg }} />
      <div className="absolute inset-0 bg-background/60" />

      {/* Number */}
      <div
        className="absolute top-8 right-8 font-mono text-8xl font-black opacity-[0.04] select-none"
        style={{ color: accent }}
      >
        0{index + 1}
      </div>

      {/* Content */}
      <div
        className={`relative z-10 mx-auto flex w-full max-w-6xl flex-col items-center gap-12 px-6 md:flex-row md:gap-16 ${
          isEven ? "" : "md:flex-row-reverse"
        }`}
      >
        {/* Icon side (single composite entrance layer) */}
        <div
          className="service-reveal flex flex-col items-center transition-[transform,opacity] duration-600 ease-[cubic-bezier(0.16,1,0.3,1)]"
          style={{
            opacity: hasEntered ? 1 : 0,
            transform: hasEntered
              ? "translate3d(0, 0, 0) scale(1)"
              : "translate3d(0, 0, 0) scale(0.82)",
          }}
        >
          <div
            className="relative flex h-40 w-40 items-center justify-center rounded-3xl md:h-56 md:w-56"
            style={{
              background: `radial-gradient(circle at center, ${accent}18 0%, ${accent}06 100%)`,
              border: `1px solid ${accent}20`,
              boxShadow: `0 0 60px ${accent}15, inset 0 0 40px ${accent}08`,
            }}
          >
            {/* Rotating ring (GPU-only CSS transform) */}
            <div
              className="service-spin-ring absolute inset-0 rounded-3xl"
              style={{
                border: `1px solid ${accent}30`,
                boxShadow: `0 0 20px ${accent}10`,
                animation: "dc-spin-slow 20s linear infinite",
                animationPlayState: playState,
              }}
            />

            {/* GPU-only opacity glow layer replacing animated filter: drop-shadow */}
            <div
              aria-hidden="true"
              className="service-icon-glow pointer-events-none absolute inset-6 rounded-full"
              style={{
                background: `radial-gradient(circle, ${accent}35 0%, transparent 70%)`,
                animation: "dc-glow-pulse 2.2s ease-in-out infinite",
                animationPlayState: playState,
              }}
            />

            <div
              className="relative z-10 text-6xl md:text-8xl"
              style={{ color: accent }}
            >
              {icon}
            </div>
          </div>

          {/* Index indicator */}
          <div className="mt-6 flex gap-2">
            {[0, 1, 2, 3].map((i) => (
              <div
                key={i}
                className="h-1 rounded-full transition-[width] duration-300"
                style={{
                  width: i === index ? 24 : 8,
                  background: i === index ? accent : `${accent}30`,
                }}
              />
            ))}
          </div>
        </div>

        {/* Text side (consolidated GPU-only transitions) */}
        <div
          className="service-reveal flex flex-col gap-6 md:max-w-lg transition-[transform,opacity] duration-600 ease-out"
          style={{
            opacity: hasEntered ? 1 : 0,
            transform: hasEntered
              ? "translate3d(0, 0, 0)"
              : "translate3d(0, 24px, 0)",
            transitionDelay: "80ms",
          }}
        >
          <div>
            <span
              className="mb-3 inline-block rounded-full px-3 py-1 text-xs font-semibold uppercase tracking-widest"
              style={{
                background: `${accent}15`,
                color: accent,
                border: `1px solid ${accent}25`,
              }}
            >
              {subtitle}
            </span>
            <h2 className="text-5xl font-black tracking-tight text-foreground md:text-7xl">
              {title}
            </h2>
          </div>

          <p className="text-base text-muted-foreground leading-relaxed md:text-lg">
            {text}
          </p>

          <ul className="flex flex-col gap-3">
            {points.map((point, i) => (
              <li
                key={i}
                className="service-reveal flex items-center gap-3 text-sm text-foreground/80 transition-[transform,opacity] duration-500 ease-out"
                style={{
                  opacity: hasEntered ? 1 : 0,
                  transform: hasEntered
                    ? "translate3d(0, 0, 0)"
                    : "translate3d(-10px, 0, 0)",
                  transitionDelay: `${160 + i * 60}ms`,
                }}
              >
                <span
                  className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full text-xs"
                  style={{ background: `${accent}20`, color: accent }}
                >
                  ✓
                </span>
                {point}
              </li>
            ))}
          </ul>
        </div>
      </div>

      {/* Scroll indicator */}
      {!isLast && (
        <div
          className="service-chevron absolute bottom-6 left-1/2 flex flex-col items-center gap-1"
          style={{
            animation: "dc-chevron-bob 1.5s ease-in-out infinite",
            animationPlayState: playState,
          }}
        >
          <ChevronDown className="h-5 w-5 text-muted-foreground/40" />
        </div>
      )}

      <style jsx>{`
        @keyframes dc-spin-slow {
          from {
            transform: rotate(0deg);
          }
          to {
            transform: rotate(360deg);
          }
        }
        @keyframes dc-glow-pulse {
          0%,
          100% {
            opacity: 0.25;
            transform: scale(0.95);
          }
          50% {
            opacity: 0.75;
            transform: scale(1.05);
          }
        }
        @keyframes dc-chevron-bob {
          0%,
          100% {
            transform: translate3d(-50%, 0, 0);
          }
          50% {
            transform: translate3d(-50%, 6px, 0);
          }
        }
        @media (prefers-reduced-motion: reduce) {
          .service-reveal {
            transition: none !important;
            opacity: 1 !important;
            transform: none !important;
          }
          .service-spin-ring,
          .service-icon-glow,
          .service-chevron {
            animation: none !important;
          }
        }
      `}</style>
    </section>
  );
}
