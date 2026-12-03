"use client";

const NODES = [
  { id: 0, size: 3, x: 8, y: 15, delay: 0.2 },
  { id: 1, size: 4, x: 18, y: 65, delay: 1.4 },
  { id: 2, size: 2.5, x: 26, y: 32, delay: 2.8 },
  { id: 3, size: 3.5, x: 34, y: 78, delay: 0.9 },
  { id: 4, size: 4.5, x: 42, y: 22, delay: 3.2 },
  { id: 5, size: 3, x: 50, y: 54, delay: 1.8 },
  { id: 6, size: 2.5, x: 58, y: 85, delay: 4.1 },
  { id: 7, size: 4, x: 66, y: 18, delay: 0.5 },
  { id: 8, size: 3, x: 74, y: 42, delay: 2.3 },
  { id: 9, size: 4.5, x: 82, y: 70, delay: 3.7 },
  { id: 10, size: 3, x: 90, y: 28, delay: 1.1 },
  { id: 11, size: 3.5, x: 14, y: 88, delay: 2.5 },
  { id: 12, size: 2.5, x: 46, y: 10, delay: 4.4 },
  { id: 13, size: 4, x: 70, y: 90, delay: 0.7 },
  { id: 14, size: 3, x: 94, y: 60, delay: 3.0 },
];

interface BgProps {
  paused?: boolean;
}

export default function SupportBgCSS({ paused = false }: BgProps) {
  const playState = paused ? "paused" : "running";

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 w-full h-full overflow-hidden select-none"
    >
      {NODES.map((node) => (
        <div
          key={node.id}
          className="support-bg-node absolute rounded-full bg-orange-400"
          style={{
            width: `${node.size}px`,
            height: `${node.size}px`,
            left: `${node.x}%`,
            top: `${node.y}%`,
            opacity: 0.2,
            animation: `dc-pulse-move 6s ease-in-out ${node.delay}s infinite alternate`,
            animationPlayState: playState,
          }}
        />
      ))}

      <style jsx>{`
        @keyframes dc-pulse-move {
          0% {
            transform: translate3d(0, 0, 0) scale(1);
            opacity: 0.15;
          }
          50% {
            transform: translate3d(10px, -10px, 0) scale(1.3);
            opacity: 0.25;
          }
          100% {
            transform: translate3d(-10px, 10px, 0) scale(1);
            opacity: 0.15;
          }
        }
        @media (prefers-reduced-motion: reduce) {
          .support-bg-node {
            animation: none !important;
          }
        }
      `}</style>
    </div>
  );
}
