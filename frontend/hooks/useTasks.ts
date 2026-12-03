import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { get, post, put, del } from "@/data/api";
import { toast } from "sonner";

export type TaskStatus = "pending" | "InProgress" | "review" | "completed";
export type TaskPriority = "low" | "medium" | "high";

export interface TaskAssignee {
  _id: string;
  username: string;
  nickname: string;
  role: string;
  pic?: string | null;
}

export interface TaskItem {
  _id: string;
  title: string;
  description: string;
  assignedTo: (TaskAssignee | string)[];
  type: string;
  deadline: string;
  status: TaskStatus;
  references: string;
  priority: TaskPriority;
  createdAt?: string;
  updatedAt?: string;
}

export interface CreateTaskInput {
  title: string;
  description: string;
  assignedTo: string[];
  type: string;
  deadline: string;
  status?: TaskStatus;
  references: string;
  priority: TaskPriority;
}

export type UpdateTaskInput = Partial<CreateTaskInput>;

export const useTasks = () =>
  useQuery({
    queryKey: ["tasks"],
    queryFn: async () => {
      const res = await get<{ tasks: TaskItem[] }>("/api/admin/tasks");
      if (!res.ok) throw new Error(res.message || "Failed to load tasks");
      return res.data?.tasks ?? [];
    },
  });

export const useCreateTask = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (input: CreateTaskInput) => {
      const res = await post<{ newtask?: TaskItem; errors?: { msg: string }[] }>(
        "/api/admin/tasks",
        input
      );
      if (!res.ok) {
        const firstError = (res.data as { errors?: { msg: string }[] } | null)?.errors?.[0]?.msg;
        throw new Error(firstError || res.message || "Failed to create task");
      }
      return res.data?.newtask;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["tasks"] });
      queryClient.invalidateQueries({ queryKey: ["admins"] });
      queryClient.invalidateQueries({ queryKey: ["my-profile"] });
      toast.success("Task created successfully");
    },
    onError: (err: Error) => toast.error(err.message || "Failed to create task"),
  });
};

export const useUpdateTask = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, data }: { id: string; data: UpdateTaskInput }) => {
      const res = await put<{
        data?: { newtask?: TaskItem };
        errors?: { msg: string }[];
      }>(`/api/admin/tasks/${id}`, data);
      if (!res.ok) {
        const firstError = res.data?.errors?.[0]?.msg;
        throw new Error(firstError || res.message || "Failed to update task");
      }
      return res.data?.data?.newtask;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["tasks"] });
      queryClient.invalidateQueries({ queryKey: ["admins"] });
      queryClient.invalidateQueries({ queryKey: ["my-profile"] });
      toast.success("Task updated successfully");
    },
    onError: (err: Error) => toast.error(err.message || "Failed to update task"),
  });
};

export const useDeleteTask = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) => {
      const res = await del(`/api/admin/tasks/${id}`);
      if (!res.ok) throw new Error(res.message || "Failed to delete task");
      return res;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["tasks"] });
      queryClient.invalidateQueries({ queryKey: ["admins"] });
      queryClient.invalidateQueries({ queryKey: ["my-profile"] });
      toast.success("Task deleted");
    },
    onError: (err: Error) => toast.error(err.message || "Failed to delete task"),
  });
};
