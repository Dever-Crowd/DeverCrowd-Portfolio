import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { get, post, del } from "@/data/api";
import { toast } from "sonner";

export interface AdminComment {
  _id: string;
  commentText: string;
  userId: string;
  username: string;
  createdAt?: string;
  updatedAt?: string;
}

export const useComments = (userId?: string) =>
  useQuery({
    queryKey: ["comments", userId || "me"],
    queryFn: async () => {
      const query = userId ? `?userId=${encodeURIComponent(userId)}` : "";
      const res = await get<{ comments: AdminComment[] }>(`/api/admin/comments${query}`);
      if (!res.ok) throw new Error(res.message || "Failed to load comments");
      return res.data?.comments ?? [];
    },
  });

export const useCreateComment = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (commentText: string) => {
      const res = await post<{
        newComment?: AdminComment;
        errors?: { msg: string }[];
      }>("/api/admin/comments", { commentText });
      if (!res.ok) {
        const firstError = (res.data as { errors?: { msg: string }[] } | null)?.errors?.[0]?.msg;
        throw new Error(firstError || res.message || "Failed to post comment");
      }
      return res.data?.newComment;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["comments"] });
      queryClient.invalidateQueries({ queryKey: ["admins"] });
      queryClient.invalidateQueries({ queryKey: ["my-profile"] });
      toast.success("Comment posted");
    },
    onError: (err: Error) => toast.error(err.message || "Failed to post comment"),
  });
};

export const useDeleteComment = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) => {
      const res = await del(`/api/admin/comments/${id}`);
      if (!res.ok) throw new Error(res.message || "Failed to delete comment");
      return res;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["comments"] });
      queryClient.invalidateQueries({ queryKey: ["admins"] });
      queryClient.invalidateQueries({ queryKey: ["my-profile"] });
      toast.success("Comment deleted");
    },
    onError: (err: Error) => toast.error(err.message || "Failed to delete comment"),
  });
};
