"use client";

const CODE_LINES = [
  "const app = express()",
  "await db.connect()",
  "router.get('/api', handler)",
  "npm run build",
  "git commit -m 'feat'",
  "docker-compose up",
  "SELECT * FROM users",
  "res.json({ ok: true })",
  "useEffect(() => {}, [])",
  "export default function()",
  "import { NextResponse }",
  "tailwind.config.js",
];

const STREAMS = [
  { id: 0, x: "3%", y: -40, speed: 5.2, lineIndex: 0, fontSize: 11, opacity: 0.07 },
  { id: 1, x: "11%", y: -80, speed: 6.4, lineIndex: 1, fontSize: 12, opacity: 0.06 },
  { id: 2, x: "19%", y: -20, speed: 4.8, lineIndex: 2, fontSize: 10, opacity: 0.09 },
  { id: 3, x: "27%", y: -65, speed: 7.1, lineIndex: 3, fontSize: 13, opacity: 0.05 },
  { id: 4, x: "35%", y: -30, speed: 5.7, lineIndex: 4, fontSize: 11, opacity: 0.08 },
  { id: 5, x: "43%", y: -90, speed: 6.8, lineIndex: 5, fontSize: 12, opacity: 0.06 },
  { id: 6, x: "51%", y: -45, speed: 4.9, lineIndex: 6, fontSize: 11, opacity: 0.09 },
  { id: 7, x: "59%", y: -70, speed: 7.4, lineIndex: 7, fontSize: 13, opacity: 0.05 },
  { id: 8, x: "67%", y: -25, speed: 5.5, lineIndex: 8, fontSize: 10, opacity: 0.08 },
  { id: 9, x: "75%", y: -85, speed: 6.2, lineIndex: 9, fontSize: 12, opacity: 0.06 },
  { id: 10, x: "83%", y: -50, speed: 5.1, lineIndex: 10, fontSize: 11, opacity: 0.09 },
  { id: 11, x: "91%", y: -60, speed: 6.9, lineIndex: 11, fontSize: 12, opacity: 0.07 },
];

interface BgProps {
  paused?: boolean;
}

export default function DevBgCSS({ paused = false }: BgProps) {
  const playState = paused ? "paused" : "running";

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 w-full h-full overflow-hidden opacity-80 font-mono select-none"
    >
      {STREAMS.map((s) => (
        <div
          key={s.id}
          className="dev-bg-stream absolute whitespace-nowrap"
          style={{
            left: s.x,
            top: `${s.y}px`,
            fontSize: `${s.fontSize}px`,
            opacity: s.opacity,
            animation: `dc-fall ${s.speed}s linear infinite`,
            animationPlayState: playState,
          }}
        >
          {CODE_LINES[s.lineIndex]}
        </div>
      ))}

      <style jsx>{`
        @keyframes dc-fall {
          0% {
            transform: translate3d(0, 0, 0);
          }
          100% {
            transform: translate3d(0, 120vh, 0);
          }
        }
        @media (prefers-reduced-motion: reduce) {
          .dev-bg-stream {
            animation: none !important;
          }
        }
      `}</style>
    </div>
  );
}
