"use client";

import { useState, type MouseEvent } from "react";
import { AnimatePresence, motion } from "motion/react";
import Image from "next/image";
import { BsArrowUpRight } from "react-icons/bs";
import { ChevronLeft, ChevronRight, Images } from "lucide-react";
import type { NormalizedProject } from "@/hooks/useProjects";
import { useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";

interface ProjectCardProps {
    project: NormalizedProject;
    index: number;
}

export default function ProjectCard({ project, index }: ProjectCardProps) {
    const t = useTranslations("Works");
    const [hovered, setHovered] = useState(false);
    const [activeSlide, setActiveSlide] = useState(0);
    const isWide = index % 5 === 0 || index % 5 === 3;

    const images = project.images.length > 0
        ? project.images
        : project.pic
            ? [project.pic]
            : [];
    const total = images.length;
    const hasMultiple = total > 1;
    const currentIndex = total > 0 ? activeSlide % total : 0;
    const currentSrc = images[currentIndex] || "";

    const handlePrev = (e: MouseEvent<HTMLButtonElement>) => {
        e.preventDefault();
        e.stopPropagation();
        if (!hasMultiple) return;
        setActiveSlide((prev) => (prev - 1 + total) % total);
    };

    const handleNext = (e: MouseEvent<HTMLButtonElement>) => {
        e.preventDefault();
        e.stopPropagation();
        if (!hasMultiple) return;
        setActiveSlide((prev) => (prev + 1) % total);
    };

    const handleSelect = (e: MouseEvent<HTMLButtonElement>, idx: number) => {
        e.preventDefault();
        e.stopPropagation();
        setActiveSlide(idx);
    };

    return (
        <div
            className="group relative block overflow-hidden rounded-2xl border border-white/8 bg-card"
            style={{ aspectRatio: isWide ? "16/7" : "4/3" }}
            onMouseEnter={() => setHovered(true)}
            onMouseLeave={() => setHovered(false)}
        >
            <Link
                href={`/works/${project._id}`}
                aria-label={project.title}
                className="absolute inset-0 z-10"
            />

            <AnimatePresence mode="wait" initial={false}>
                {currentSrc && (
                    <motion.div
                        key={`${currentSrc}-${currentIndex}`}
                        initial={{ opacity: 0.45 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0.45 }}
                        transition={{ duration: 0.25 }}
                        className="absolute inset-0"
                    >
                        <Image
                            src={currentSrc}
                            alt={`${project.title} ${currentIndex + 1}`}
                            fill
                            className="object-cover transition-transform duration-700 group-hover:scale-105"
                            unoptimized={currentSrc.startsWith("http")}
                            sizes="(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 33vw"
                        />
                    </motion.div>
                )}
            </AnimatePresence>

            <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/75 via-black/20 to-black/20" />

            <motion.div
                className="pointer-events-none absolute inset-0 bg-primary/20"
                animate={{ opacity: hovered ? 1 : 0 }}
                transition={{ duration: 0.3 }}
            />

            {hasMultiple && (
                <>
                    {/* Multi-image badge */}
                    <div className="pointer-events-none absolute left-4 top-4 z-20 inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-black/55 px-2.5 py-1 text-[11px] font-medium text-white backdrop-blur-md">
                        <Images className="h-3.5 w-3.5 text-primary" />
                        <span>
                            {currentIndex + 1}/{total}
                        </span>
                    </div>

                    {/* Dot indicators */}
                    <div className="absolute right-4 top-4 z-20 flex items-center gap-1.5 rounded-full bg-black/45 px-2 py-1.5 backdrop-blur-md">
                        {images.map((_, idx) => (
                            <button
                                key={idx}
                                type="button"
                                onClick={(e) => handleSelect(e, idx)}
                                aria-label={`${project.title} ${idx + 1}`}
                                className={`h-1.5 rounded-full transition-all ${
                                    idx === currentIndex
                                        ? "w-4 bg-white"
                                        : "w-1.5 bg-white/45 hover:bg-white/80"
                                }`}
                            />
                        ))}
                    </div>

                    {/* Left / Right flip controls */}
                    <button
                        type="button"
                        onClick={handlePrev}
                        aria-label={t("prev_image")}
                        className="absolute left-3 top-1/2 z-20 flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-full border border-white/20 bg-black/55 text-white opacity-90 backdrop-blur-md transition hover:scale-105 hover:bg-black/80 sm:opacity-0 sm:group-hover:opacity-100"
                    >
                        <ChevronLeft className="h-4 w-4" />
                    </button>
                    <button
                        type="button"
                        onClick={handleNext}
                        aria-label={t("next_image")}
                        className="absolute right-3 top-1/2 z-20 flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-full border border-white/20 bg-black/55 text-white opacity-90 backdrop-blur-md transition hover:scale-105 hover:bg-black/80 sm:opacity-0 sm:group-hover:opacity-100"
                    >
                        <ChevronRight className="h-4 w-4" />
                    </button>
                </>
            )}

            <div className="pointer-events-none absolute bottom-0 left-0 right-0 z-10 p-5">
                <motion.div
                    animate={{ y: hovered ? 0 : 8, opacity: hovered ? 1 : 0.85 }}
                    transition={{ duration: 0.3 }}
                >
                    <div className="flex items-end justify-between gap-3">
                        <div>
                            {project.category && (
                                <span className="mb-2 inline-block rounded-full bg-white/10 px-2.5 py-0.5 text-xs text-white/70 backdrop-blur-sm">
                                    {project.category}
                                </span>
                            )}
                            <h3 className="text-lg font-bold text-white leading-tight">{project.title}</h3>
                            {project.client && (
                                <p className="mt-0.5 text-xs text-white/50">{project.client}</p>
                            )}
                        </div>

                        <motion.div
                            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-white/10 backdrop-blur-sm border border-white/20"
                            animate={{ scale: hovered ? 1 : 0.8, opacity: hovered ? 1 : 0 }}
                            transition={{ duration: 0.25 }}
                        >
                            <BsArrowUpRight className="h-4 w-4 text-white" />
                        </motion.div>
                    </div>
                </motion.div>
            </div>
        </div>
    );
}