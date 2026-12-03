import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { get, put } from "@/data/api";
import { toast } from "sonner";

export interface HeroStats {
  projects: number;
  customers: number;
  yrsExp: number;
  industries: number;
}

export const DEFAULT_HERO_STATS: HeroStats = {
  projects: 0,
  customers: 0,
  yrsExp: 0,
  industries: 0,
};

export const useHeroStats = () =>
  useQuery({
    queryKey: ["site-stats"],
    queryFn: async () => {
      const res = await get<{ stats: HeroStats }>("/api/stats");
      if (!res.ok || !res.data?.stats) {
        return DEFAULT_HERO_STATS;
      }
      return res.data.stats;
    },
    placeholderData: DEFAULT_HERO_STATS,
    staleTime: 1000 * 60 * 5,
  });

export const useUpdateHeroStats = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (input: HeroStats) => {
      const res = await put<{ data?: { stats?: HeroStats } }>(
        "/api/stats",
        input
      );
      if (!res.ok) {
        throw new Error(res.message || "Failed to update stats");
      }
      return res.data?.data?.stats ?? input;
    },
    onSuccess: (updated) => {
      queryClient.setQueryData(["site-stats"], updated);
      queryClient.invalidateQueries({ queryKey: ["site-stats"] });
      toast.success("Hero stats updated");
    },
    onError: (err: Error) => {
      toast.error(err.message || "Update failed");
    },
  });
};
