import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { get, del } from "@/data/api";
import { mediaUrl } from "@/lib/mediaUrl";
import { toast } from "sonner";

export interface NamedItem {
    name: string;
}

export interface Project {
    _id: string;
    title: string;
    name: string;
    description: string;
    client: string;
    timeSpend: string;
    category: string;
    status: string;
    pic: string;
    images?: string[];
    live: string;
    github: string;
    stack: NamedItem[];
    industry: NamedItem[];
    scope: NamedItem[];
}

export interface NormalizedProject {
    name: string;
    title: string;
    description: string;
    client: string;
    timeSpend: string;
    category: string;
    status: string;
    pic: string;
    images: string[];
    live: string;
    github: string;
    stack: NamedItem[];
    industry: NamedItem[];
    scope: NamedItem[];
    _id: string;
}

function toNamedList(arr: unknown[]): NamedItem[] {
    if (!arr?.length) return [];
    return arr.map((x) =>
        typeof x === "string" ? { name: x } : { name: (x as Record<string, string>)?.name ?? String(x) }
    );
}

function normalizeImages(pic?: string, rawImages?: unknown[]): string[] {
    const resolved = Array.isArray(rawImages)
        ? rawImages
              .map((img) => (typeof img === "string" ? mediaUrl(img) : ""))
              .filter(Boolean)
        : [];
    const cover = mediaUrl(pic);

    if (resolved.length === 0) {
        return cover ? [cover] : [];
    }
    if (cover && !resolved.includes(cover)) {
        return [cover, ...resolved];
    }
    return resolved;
}

export function normalizeProject(p: Partial<Project>): NormalizedProject {
    const images = normalizeImages(p.pic, p.images);
    return {
        _id: p._id ?? "",
        name: p.title || p.name || "",
        title: p.title || p.name || "",
        description: p.description ?? "",
        client: p.client ?? "",
        timeSpend: p.timeSpend ?? "",
        category: p.category ?? "",
        status: p.status ?? "",
        pic: images[0] || "",
        images,
        live: p.live || "",
        github: p.github || "",
        stack: toNamedList((p.stack as unknown[]) || []),
        industry: toNamedList((p.industry as unknown[]) || []),
        scope: toNamedList((p.scope as unknown[]) || []),
    };
}

export const useProjects = () =>
    useQuery({
        queryKey: ["projects"],
        queryFn: async () => {
            const res = await get<{ projects: Project[] }>("/api/projects");
            if (!res.ok) throw new Error(res.message || "Failed to load projects");
            return (res.data?.projects ?? []).map(normalizeProject);
        },
        staleTime: 1000 * 60 * 5,
    });

export const useDeleteProject = () => {
    const queryClient = useQueryClient();
    return useMutation({
        mutationFn: (id: string) => del(`/api/projects/${id}`),
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ["projects"] });
            toast.success("Project deleted");
        },
        onError: () => toast.error("Delete failed"),
    });
};
