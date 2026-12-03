"use client";

const PULSES = [200, 400, 600];

interface BgProps {
  paused?: boolean;
}

export default function SecurityBgCSS({ paused = false }: BgProps) {
  const playState = paused ? "paused" : "running";

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 w-full h-full overflow-hidden select-none"
    >
      <div
        className="absolute inset-0 w-full h-full"
        style={{
          backgroundImage: `
            linear-gradient(to right, rgba(52,211,153,0.04) 1px, transparent 1px),
            linear-gradient(to bottom, rgba(52,211,153,0.04) 1px, transparent 1px)
          `,
          backgroundSize: "40px 40px",
        }}
      />

      <div
        className="security-bg-scan absolute left-0 top-0 w-full h-20"
        style={{
          background:
            "linear-gradient(to bottom, transparent, rgba(52,211,153,0.06), transparent)",
          animation: "dc-scan 4s linear infinite",
          animationPlayState: playState,
        }}
      />

      {PULSES.map((size, i) => (
        <div
          key={size}
          className="security-bg-pulse absolute left-1/2 top-1/2 rounded-full border border-green-500"
          style={{
            width: `${size}px`,
            height: `${size}px`,
            marginLeft: `-${size / 2}px`,
            marginTop: `-${size / 2}px`,
            opacity: 0.05,
            animation: `dc-sec-pulse ${3 + i}s ease-out infinite`,
            animationPlayState: playState,
          }}
        />
      ))}

      <style jsx>{`
        @keyframes dc-scan {
          0% {
            transform: translate3d(0, -100%, 0);
          }
          100% {
            transform: translate3d(0, 100vh, 0);
          }
        }
        @keyframes dc-sec-pulse {
          0% {
            transform: scale(0.2);
            opacity: 0.06;
          }
          50% {
            transform: scale(1);
            opacity: 0.04;
          }
          100% {
            transform: scale(0.2);
            opacity: 0.06;
          }
        }
        @media (prefers-reduced-motion: reduce) {
          .security-bg-scan,
          .security-bg-pulse {
            animation: none !important;
          }
        }
      `}</style>
    </div>
  );
}
