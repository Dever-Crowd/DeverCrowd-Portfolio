"use client";

const SHAPES = [
  { id: 0, size: 72, x: 12, y: 18, speed: 6.2, opacity: 0.06 },
  { id: 1, size: 46, x: 28, y: 74, speed: 5.4, opacity: 0.05 },
  { id: 2, size: 94, x: 44, y: 26, speed: 7.5, opacity: 0.04 },
  { id: 3, size: 58, x: 64, y: 66, speed: 6.8, opacity: 0.07 },
  { id: 4, size: 84, x: 82, y: 20, speed: 7.1, opacity: 0.05 },
  { id: 5, size: 40, x: 18, y: 48, speed: 5.9, opacity: 0.06 },
  { id: 6, size: 68, x: 54, y: 82, speed: 6.5, opacity: 0.04 },
  { id: 7, size: 52, x: 76, y: 44, speed: 5.7, opacity: 0.07 },
  { id: 8, size: 88, x: 90, y: 76, speed: 7.8, opacity: 0.05 },
  { id: 9, size: 44, x: 36, y: 12, speed: 6.0, opacity: 0.06 },
];

const LINES = [
  { id: 0, left: 0, offset: 8 },
  { id: 1, left: 14, offset: 14 },
  { id: 2, left: 28, offset: 4 },
  { id: 3, left: 42, offset: 18 },
  { id: 4, left: 56, offset: 10 },
  { id: 5, left: 70, offset: 16 },
  { id: 6, left: 84, offset: 6 },
];

interface BgProps {
  paused?: boolean;
}

export default function DesignBgCSS({ paused = false }: BgProps) {
  const playState = paused ? "paused" : "running";

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 w-full h-full overflow-hidden select-none"
    >
      {SHAPES.map((s) => (
        <div
          key={s.id}
          className="design-bg-shape absolute rounded-full"
          style={{
            width: `${s.size}px`,
            height: `${s.size}px`,
            left: `${s.x}%`,
            top: `${s.y}%`,
            opacity: s.opacity,
            background:
              "radial-gradient(circle, rgba(167,139,250,0.4) 0%, transparent 100%)",
            animation: `dc-float-shape ${s.speed}s ease-in-out infinite alternate`,
            animationPlayState: playState,
          }}
        />
      ))}

      {LINES.map((l) => (
        <div
          key={l.id}
          className="design-bg-line absolute top-0 h-full w-px bg-purple-300 opacity-[0.05]"
          style={{
            left: `${l.left}%`,
            transform: `translate3d(${l.offset}px, 0, 0)`,
            animation: "dc-float-line 8s ease-in-out infinite alternate",
            animationPlayState: playState,
          }}
        />
      ))}

      <style jsx>{`
        @keyframes dc-float-shape {
          0% {
            transform: translate3d(0, 0, 0);
          }
          100% {
            transform: translate3d(15px, -20px, 0);
          }
        }
        @keyframes dc-float-line {
          0% {
            transform: translate3d(0, 0, 0);
          }
          100% {
            transform: translate3d(20px, 0, 0);
          }
        }
        @media (prefers-reduced-motion: reduce) {
          .design-bg-shape,
          .design-bg-line {
            animation: none !important;
          }
        }
      `}</style>
    </div>
  );
}
