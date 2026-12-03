"use client";

import React, { useMemo } from "react";

const hexToRgb = (hex) => {
  const m = /^#?([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i.exec(hex);
  if (!m) return [99, 102, 241];
  return [parseInt(m[1], 16), parseInt(m[2], 16), parseInt(m[3], 16)];
};

/**
 * Lightweight static radial glow background.
 * Avoids filter: blur(), mix-blend-mode, scroll listeners, and continuous GPU keyframes.
 */
export default function LightRaysCSS({
  raysColor = "#6366f1",
  opacity = 0.28,
  className = "",
}) {
  const [r, g, b] = useMemo(() => hexToRgb(raysColor), [raysColor]);

  return (
    <div
      aria-hidden="true"
      className={`pointer-events-none absolute inset-0 overflow-hidden select-none ${className}`}
      style={{ opacity }}
    >
      <div
        className="absolute inset-0"
        style={{
          background: `
            radial-gradient(ellipse 75% 45% at 50% 0%, rgba(${r}, ${g}, ${b}, 0.22), transparent 70%),
            radial-gradient(ellipse 40% 55% at 35% 5%, rgba(${r}, ${g}, ${b}, 0.12), transparent 68%),
            radial-gradient(ellipse 40% 55% at 65% 5%, rgba(146, 56, 248, 0.1), transparent 68%)
          `,
        }}
      />
    </div>
  );
}
