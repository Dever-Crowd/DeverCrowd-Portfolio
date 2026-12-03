"use client";

/**
 * Multi-layered ambient spotlight + masked light rays background.
 * Uses CSS variables (--primary, --accent), zero filter: blur(), zero mix-blend-mode,
 * and slow GPU-composited translate3d() keyframes.
 */
export default function HeroGlow() {
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 z-0 overflow-hidden select-none"
    >
      {/* 1. Soft ambient top spotlight */}
      <div
        className="hero-glow-drift absolute -top-24 left-1/2 h-[540px] w-[140%]"
        style={{
          background: `
            radial-gradient(
              ellipse 52% 65% at 50% 8%,
              color-mix(in srgb, var(--primary) 24%, transparent) 0%,
              color-mix(in srgb, var(--accent) 12%, transparent) 38%,
              transparent 74%
            )
          `,
        }}
      />

      {/* 2. Subtle masked conic light rays */}
      <div
        className="hero-rays-drift absolute -top-12 left-1/2 h-[88%] w-[130%]"
        style={{
          background: `
            conic-gradient(
              from 145deg at 50% 0%,
              transparent 0deg,
              color-mix(in srgb, var(--primary) 16%, transparent) 18deg,
              transparent 36deg,
              color-mix(in srgb, var(--accent) 14%, transparent) 52deg,
              transparent 72deg,
              color-mix(in srgb, var(--primary) 12%, transparent) 88deg,
              transparent 110deg
            )
          `,
          WebkitMaskImage:
            "radial-gradient(ellipse 68% 78% at 50% 0%, rgba(0,0,0,0.95) 0%, rgba(0,0,0,0.45) 52%, transparent 82%)",
          maskImage:
            "radial-gradient(ellipse 68% 78% at 50% 0%, rgba(0,0,0,0.95) 0%, rgba(0,0,0,0.45) 52%, transparent 82%)",
        }}
      />

      {/* 3. Gentle secondary depth glow near upper-mid */}
      <div
        className="absolute inset-0"
        style={{
          background: `
            radial-gradient(
              ellipse 44% 36% at 50% 42%,
              color-mix(in srgb, var(--accent) 9%, transparent) 0%,
              color-mix(in srgb, var(--primary) 4%, transparent) 45%,
              transparent 78%
            )
          `,
        }}
      />

      <style jsx>{`
        .hero-glow-drift {
          animation: dc-hero-glow-drift 18s ease-in-out infinite alternate;
        }
        .hero-rays-drift {
          animation: dc-hero-rays-drift 15s ease-in-out infinite alternate;
        }
        @keyframes dc-hero-glow-drift {
          0% {
            transform: translate3d(-50%, 0, 0);
          }
          100% {
            transform: translate3d(-48%, 10px, 0);
          }
        }
        @keyframes dc-hero-rays-drift {
          0% {
            transform: translate3d(-50%, 0, 0);
          }
          100% {
            transform: translate3d(-52%, 8px, 0);
          }
        }
        @media (prefers-reduced-motion: reduce) {
          .hero-glow-drift,
          .hero-rays-drift {
            animation: none !important;
          }
        }
      `}</style>
    </div>
  );
}
