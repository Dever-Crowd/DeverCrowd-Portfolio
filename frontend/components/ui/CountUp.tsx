"use client";

import { useEffect, useRef } from "react";

interface CountUpProps {
  to: number;
  from?: number;
  direction?: "up" | "down";
  delay?: number;
  duration?: number;
  className?: string;
  startWhen?: boolean;
  separator?: string;
  onStart?: () => void;
  onEnd?: () => void;
}

function formatNumber(value: number, separator: string): string {
  const rounded = Math.round(value);
  if (!separator) return String(rounded);
  return rounded.toString().replace(/\B(?=(\d{3})+(?!\d))/g, separator);
}

export default function CountUp({
  to,
  from = 0,
  direction = "up",
  delay = 0,
  duration = 1.2,
  className = "",
  startWhen = true,
  separator = "",
  onStart,
  onEnd,
}: CountUpProps) {
  const startVal = direction === "down" ? to : from;
  const targetVal = direction === "down" ? from : to;
  const ref = useRef<HTMLSpanElement>(null);
  const hasAnimatedRef = useRef(false);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;

    if (!startWhen) {
      el.textContent = formatNumber(startVal, separator);
      return;
    }

    const prefersReducedMotion =
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    if (prefersReducedMotion || startVal === targetVal) {
      el.textContent = formatNumber(targetVal, separator);
      return;
    }

    let rafId = 0;
    let delayId: ReturnType<typeof setTimeout> | undefined;
    let observer: IntersectionObserver | undefined;

    const runAnimation = () => {
      if (hasAnimatedRef.current) return;
      hasAnimatedRef.current = true;
      onStart?.();

      const totalMs = Math.max(duration * 1000, 100);
      const startTime = performance.now();

      const tick = (now: number) => {
        const progress = Math.min((now - startTime) / totalMs, 1);
        const eased = 1 - Math.pow(1 - progress, 3);
        const current = startVal + (targetVal - startVal) * eased;

        if (ref.current) {
          ref.current.textContent = formatNumber(current, separator);
        }

        if (progress < 1) {
          rafId = requestAnimationFrame(tick);
        } else {
          onEnd?.();
        }
      };

      rafId = requestAnimationFrame(tick);
    };

    const scheduleStart = () => {
      if (delay > 0) {
        delayId = setTimeout(runAnimation, delay * 1000);
      } else {
        runAnimation();
      }
    };

    if (typeof IntersectionObserver !== "undefined") {
      observer = new IntersectionObserver(
        ([entry]) => {
          if (entry.isIntersecting) {
            observer?.disconnect();
            scheduleStart();
          }
        },
        { threshold: 0.1 }
      );
      observer.observe(el);
    } else {
      scheduleStart();
    }

    return () => {
      observer?.disconnect();
      if (delayId) clearTimeout(delayId);
      if (rafId) cancelAnimationFrame(rafId);
    };
  }, [startWhen, startVal, targetVal, delay, duration, separator, onStart, onEnd]);

  // Reset if target changes after data loads (e.g. 0 -> actual stat)
  useEffect(() => {
    hasAnimatedRef.current = false;
  }, [targetVal]);

  return (
    <span className={className} ref={ref}>
      {formatNumber(targetVal, separator)}
    </span>
  );
}
