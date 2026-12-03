"use client";

import { useQuery } from "@tanstack/react-query";
import { useParams } from "next/navigation";
import { get } from "@/data/api";
import { normalizeProject, type Project, type NormalizedProject } from "@/hooks/useProjects";
import { Link } from "@/i18n/navigation";

import { motion } from "motion/react";
import { ArrowLeft, ExternalLink, AlertCircle, Loader2 } from "lucide-react";
import { BsGithub } from "react-icons/bs";
import { useLenis } from "@/hooks/useLenis";
import { useTranslations } from "next-intl";
import { safeExternalUrl } from "@/lib/security";
import ProjectStudioGallery from "../ProjectStudioGallery";

export default function ProjectDetail() {
  const t = useTranslations("Works");
  useLenis();
  const { id } = useParams<{ id: string }>();

  const { data: project, isLoading, isError } = useQuery<NormalizedProject>({
    queryKey: ["project", id],
    queryFn: async () => {
      // Note: assuming /api/projects/:id exists, otherwise we fetch all and find
      try {
        const res = await get<{ project: Project }>(`/api/projects/${id}`);
        if (res.ok && res.data?.project) {
          return normalizeProject(res.data.project);
        }
      } catch (err) { }

      // Fallback: fetch all and find if single fetch fails
      const allRes = await get<{ projects: Project[] }>("/api/projects");
      if (!allRes.ok) throw new Error("Failed to load project");
      const found = (allRes.data?.projects ?? []).find(p => p._id === id);
      if (!found) throw new Error("Project not found");
      return normalizeProject(found);
    },
    staleTime: 1000 * 60 * 5,
  });

  if (isLoading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-background">
        <Loader2 className="mr-2 h-6 w-6 animate-spin text-muted-foreground" />
      </div>
    );
  }

  if (isError || !project) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-background">
        <div className="flex items-center gap-3 rounded-lg border border-destructive/30 bg-destructive/10 p-6 text-sm text-destructive">
          <AlertCircle className="h-5 w-5" />
          {t("error")}
        </div>
      </div>
    );
  }

  return (
    <main dir="ltr" className="min-h-screen bg-background pt-24 pb-20">
      <div className="mx-auto max-w-5xl px-4 sm:px-6">

        {/* Back Link */}
        <motion.div
          initial={{ opacity: 0, x: -10 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: 0.4 }}
        >
          <Link href="/works" className="mb-8 inline-flex items-center gap-2 text-sm font-medium text-muted-foreground hover:text-foreground transition-colors">
            <ArrowLeft className="h-4 w-4" /> {t("back")}
          </Link>
        </motion.div>

        {/* Studio Showcase Gallery */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6 }}
        >
          <ProjectStudioGallery images={project.images} title={project.title} />
        </motion.div>

        {/* Content */}
        <motion.div
          className="mt-10 space-y-12"
          initial={{ opacity: 0, y: 30 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, delay: 0.2 }}
        >
          {/* Header & Actions */}
          <div className="flex flex-col gap-6 md:flex-row md:items-start md:justify-between">
            <div className="max-w-3xl">
              <h1 className="text-4xl md:text-6xl font-black tracking-tight text-foreground">{project.title}</h1>
              <p className="mt-4 text-lg md:text-xl text-muted-foreground leading-relaxed">{project.description}</p>
            </div>

            {(safeExternalUrl(project.live) || safeExternalUrl(project.github)) && (
              <div className="flex shrink-0 flex-wrap gap-3 pt-1">
                {safeExternalUrl(project.live) && (
                  <Link
                    href={safeExternalUrl(project.live) || "#"}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex items-center gap-2 rounded-xl bg-primary px-5 py-2.5 text-sm font-semibold text-primary-foreground shadow-lg transition hover:bg-primary/90 hover:scale-105"
                  >
                    <ExternalLink className="h-4 w-4" />
                    {t("demo")}
                  </Link>
                )}
                {safeExternalUrl(project.github) && (
                  <Link
                    href={safeExternalUrl(project.github) || "#"}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex items-center gap-2 rounded-xl border border-border bg-card px-5 py-2.5 text-sm font-semibold text-foreground shadow-lg transition hover:bg-muted hover:scale-105"
                  >
                    <BsGithub className="h-4 w-4" />
                    {t("code")}
                  </Link>
                )}
              </div>
            )}
          </div>

          {/* Quick Stats Grid */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            {[
              { label: t('client'), value: project.client },
              { label: t('timeline'), value: project.timeSpend },
              { label: t('category'), value: project.category },
              { label: t('status'), value: project.status },
            ].map(({ label, value }) =>
              value ? (
                <div key={label} className="rounded-2xl border border-border bg-card p-5">
                  <p className="text-xs font-medium text-muted-foreground uppercase tracking-wider mb-2">{label}</p>
                  <p className="text-base font-semibold text-foreground">{value}</p>
                </div>
              ) : null
            )}
          </div>

          <hr className="border-border" />

          {/* Detailed Lists */}
          <div className="grid md:grid-cols-2 gap-12">
            {[
              { label: t('stack'), items: project.stack },
              { label: t('industry'), items: project.industry },
              { label: t('scope'), items: project.scope },
            ].map(({ label, items }) =>
              items && items.length > 0 ? (
                <div key={label}>
                  <h3 className="text-lg font-bold text-foreground mb-4">{label}</h3>
                  <div className="flex flex-wrap gap-2">
                    {items.map((item, i) => (
                      <span
                        key={i}
                        className="rounded-full border border-primary/20 bg-primary/10 px-4 py-1.5 text-sm font-medium text-primary shadow-sm"
                      >
                        {item.name}
                      </span>
                    ))}
                  </div>
                </div>
              ) : null
            )}
          </div>

        </motion.div>
      </div>
    </main>
  );
}
