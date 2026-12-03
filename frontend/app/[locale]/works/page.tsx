"use client";

import { useMemo, useState } from "react";
import { Loader2, AlertCircle } from "lucide-react";
import { useTranslations } from "next-intl";
import { useProjects, type NormalizedProject } from "@/hooks/useProjects";
import { useLenis } from "@/hooks/useLenis";
import WorksHero from "./WorksHero";
import ProjectCard from "./ProjectCard";

export default function WorksPage() {
  const t = useTranslations("Works");
  const ALL = t("all");

  useLenis();
  const { data: projects = [], isLoading, isError } = useProjects();
  const [activeCategory, setActiveCategory] = useState(ALL);

  const completed = useMemo(
    () => projects.filter((p) => p.status === "completed"),
    [projects]
  );

  const categories = useMemo(() => {
    const cats = completed
      .map((p: NormalizedProject) => p.category)
      .filter(Boolean);
    return [ALL, ...Array.from(new Set(cats))];
  }, [completed, ALL]);

  const filtered = useMemo(
    () =>
      activeCategory === ALL
        ? completed
        : completed.filter((p) => p.category === activeCategory),
    [completed, activeCategory, ALL]
  );

  return (
    <div className="min-h-screen bg-background">
      <WorksHero />

      {/* Filter */}
      <div className="sticky top-16 z-30 border-b border-border bg-background/95">
        <div className="mx-auto max-w-7xl px-4 sm:px-6">
          <div className="flex gap-1 overflow-x-auto py-3 scrollbar-none">
            {categories.map((cat) => {
              const isActive = activeCategory === cat;
              return (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setActiveCategory(cat)}
                  className={`relative shrink-0 rounded-full px-4 py-1.5 text-sm font-medium transition-colors duration-200 ${
                    isActive
                      ? "bg-primary text-primary-foreground"
                      : "text-muted-foreground hover:text-foreground"
                  }`}
                >
                  {cat}
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Loading */}
      {isLoading && (
        <div className="flex items-center justify-center py-24 text-muted-foreground">
          <Loader2 className="mr-2 h-5 w-5 animate-spin" />
          {t("loading")}
        </div>
      )}

      {/* Error */}
      {isError && (
        <div className="flex items-center justify-center gap-3 rounded-lg border border-destructive/30 bg-destructive/10 p-6 text-sm text-destructive">
          <AlertCircle className="h-4 w-4 shrink-0" />
          {t("error")}
        </div>
      )}

      {/* Grid */}
      <div dir="ltr" className="mx-auto max-w-7xl px-4 py-12 sm:px-6">
        {filtered.length === 0 && !isLoading ? (
          <div className="py-24 text-center text-muted-foreground">
            {t("empty")}
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
            {filtered.map((project, index) => (
              <div
                key={project._id || project.name}
                className={`works-card-enter ${
                  index % 5 === 0 || index % 5 === 3
                    ? "md:col-span-2"
                    : "md:col-span-1"
                }`}
              >
                <ProjectCard project={project} index={index} />
              </div>
            ))}
          </div>
        )}
      </div>

      <style jsx>{`
        .works-card-enter {
          animation: dc-card-in 0.3s cubic-bezier(0.16, 1, 0.3, 1) both;
        }
        @keyframes dc-card-in {
          from {
            opacity: 0.7;
            transform: translate3d(0, 10px, 0) scale(0.985);
          }
          to {
            opacity: 1;
            transform: translate3d(0, 0, 0) scale(1);
          }
        }
        @media (prefers-reduced-motion: reduce) {
          .works-card-enter {
            animation: none !important;
          }
        }
      `}</style>
    </div>
  );
}
