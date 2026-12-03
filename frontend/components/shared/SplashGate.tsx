"use client";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import SplashScreen from "@/components/shared/SplashScreen";
import { get } from "@/data/api";
import { normalizeProject, type Project } from "@/hooks/useProjects";
import { DEFAULT_HERO_STATS, type HeroStats } from "@/hooks/useStats";
import { cn } from "@/lib/utils";

interface SplashGateProps {
  children: React.ReactNode;
}

const SPLASH_KEY = "dc_splash_done";
const MIN_SPLASH_MS = 700;
const MAX_SPLASH_MS = 2400;

function preloadAppResources(queryClient: ReturnType<typeof useQueryClient>) {
  const chunkLoads = [
    import("@/components/ui/CountUp"),
    import("motion/react"),
    import("lenis"),
    import("@/components/shared/DomeGallery"),
    import("@/components/shared/TiltedCard"),
    import("@/app/[locale]/services/backgrounds/DesignBg"),
    import("@/app/[locale]/services/backgrounds/DevBg"),
    import("@/app/[locale]/services/backgrounds/SecurityBg"),
    import("@/app/[locale]/services/backgrounds/SupportBg"),
    import("@/app/[locale]/works/ProjectStudioGallery"),
  ];

  const dataPrefetches = [
    queryClient.prefetchQuery({
      queryKey: ["public-team"],
      queryFn: async () => {
        const res = await get<{ admins: unknown[] }>("/api/auth/team");
        return res.ok ? (res.data?.admins ?? []) : [];
      },
      staleTime: 1000 * 60 * 5,
    }),
    queryClient.prefetchQuery({
      queryKey: ["projects"],
      queryFn: async () => {
        const res = await get<{ projects: Project[] }>("/api/projects");
        return res.ok ? (res.data?.projects ?? []).map(normalizeProject) : [];
      },
      staleTime: 1000 * 60 * 5,
    }),
    queryClient.prefetchQuery({
      queryKey: ["pricing", "public"],
      queryFn: async () => {
        const res = await get<{ plans: unknown[] }>("/api/pricing");
        return res.ok ? (res.data?.plans ?? []) : [];
      },
      staleTime: 1000 * 60 * 5,
    }),
    queryClient.prefetchQuery({
      queryKey: ["site-stats"],
      queryFn: async () => {
        const res = await get<{ stats: HeroStats }>("/api/stats");
        return res.ok && res.data?.stats ? res.data.stats : DEFAULT_HERO_STATS;
      },
      staleTime: 1000 * 60 * 5,
    }),
  ];

  const fontsReady =
    typeof document !== "undefined" && document.fonts?.ready
      ? document.fonts.ready
      : Promise.resolve();

  return Promise.allSettled([...chunkLoads, ...dataPrefetches, fontsReady]);
}

export function SplashGate({ children }: SplashGateProps) {
  const pathname = usePathname();
  const queryClient = useQueryClient();
  const isAdmin = pathname?.startsWith("/admin");
  const [ready, setReady] = useState(false);

  useEffect(() => {
    if (isAdmin) {
      setReady(true);
      return;
    }

    if (typeof sessionStorage !== "undefined" && sessionStorage.getItem(SPLASH_KEY)) {
      setReady(true);
      void preloadAppResources(queryClient);
      return;
    }

    let cancelled = false;
    const start = performance.now();

    const maxWait = new Promise<void>((resolve) => {
      setTimeout(resolve, MAX_SPLASH_MS);
    });

    Promise.race([preloadAppResources(queryClient), maxWait])
      .catch(() => {})
      .finally(() => {
        if (cancelled) return;
        const elapsed = performance.now() - start;
        const remaining = Math.max(0, MIN_SPLASH_MS - elapsed);
        setTimeout(() => {
          if (cancelled) return;
          if (typeof sessionStorage !== "undefined") {
            sessionStorage.setItem(SPLASH_KEY, "1");
          }
          setReady(true);
        }, remaining);
      });

    return () => {
      cancelled = true;
    };
  }, [isAdmin, queryClient]);

  const showSplash = !isAdmin && !ready;

  return (
    <>
      <div
        className={cn(
          "transition-opacity duration-500 ease-out",
          showSplash ? "pointer-events-none opacity-0" : "opacity-100"
        )}
        aria-hidden={showSplash}
      >
        {children}
      </div>
      {showSplash ? <SplashScreen /> : null}
    </>
  );
}
