import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useRouter } from "next/navigation";
import { get, post, put, del } from "@/data/api";
import {
  clearAdminSession,
  getCurrentAdminId,
  setAdminCookie,
  STORAGE_TOKEN_KEY,
} from "@/lib/auth";
import { toast } from "sonner";

export interface Admin {
  _id: string;
  username: string;
  nickname: string;
  email: string;
  role: string;
  pic: string;
  tasksNumber: number;
  tasksDone: number;
  tasks?: { title: string; deadline: string; priority: string }[];
  comments?: { username: string; userId: string; commentText: string }[];
}

export interface RegisterAdminInput {
  username: string;
  nickname: string;
  email: string;
  password: string;
  role: string;
  pic: File | null;
}

export interface UpdateAdminInput {
  username?: string;
  nickname?: string;
  email?: string;
  currentPassword?: string;
  password?: string;
  confirmPassword?: string;
  role?: string;
  pic?: File | null;
}

export interface PublicTeamMember {
  _id: string;
  nickname: string;
  role: string;
  pic: string;
}

export const usePublicTeam = () =>
  useQuery({
    queryKey: ["public-team"],
    queryFn: async () => {
      const res = await get<{ admins: PublicTeamMember[] }>("/api/auth/team");
      if (!res.ok) throw new Error(res.message || "Failed to load team");
      return res.data?.admins ?? [];
    },
    staleTime: 1000 * 60 * 5,
  });

export const useAdmins = (enabled = true) =>
  useQuery({
    queryKey: ["admins"],
    enabled,
    queryFn: async () => {
      const res = await get<{ admins: Admin[] }>("/api/admin/profiles");
      if (!res.ok) throw new Error(res.message || "Failed to load admins");
      return res.data?.admins ?? [];
    },
  });

export const useMyProfile = () =>
  useQuery({
    queryKey: ["my-profile"],
    queryFn: async () => {
      const res = await get<{ user: Admin }>("/api/admin/profiles/me");
      if (!res.ok || !res.data?.user) {
        throw new Error(res.message || "Failed to load profile");
      }
      return res.data.user;
    },
  });

function buildAdminFormData(input: UpdateAdminInput): FormData {
  const formData = new FormData();
  if (input.username !== undefined) formData.append("username", input.username);
  if (input.nickname !== undefined) formData.append("nickname", input.nickname);
  if (input.email !== undefined) formData.append("email", input.email);
  if (input.role !== undefined) formData.append("role", input.role);
  if (input.currentPassword) {
    formData.append("currentPassword", input.currentPassword);
  }
  if (input.password) {
    formData.append("password", input.password);
    if (input.confirmPassword) {
      formData.append("confirmPassword", input.confirmPassword);
    }
  }
  if (input.pic) formData.append("pic", input.pic);
  return formData;
}

function syncSelfSessionFromUpdate(payload?: {
  user?: Admin;
  token?: string | null;
}) {
  if (!payload) return;
  if (payload.token) {
    setAdminCookie(STORAGE_TOKEN_KEY, payload.token);
  }
  if (payload.user?.username) {
    setAdminCookie("username", payload.user.username);
  }
}

export const useUpdateMyProfile = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (input: UpdateAdminInput) => {
      const formData = buildAdminFormData(input);
      const res = await put<{
        data?: { user?: Admin; token?: string | null };
        errors?: { msg: string }[];
      }>("/api/admin/profiles/me", formData);
      if (!res.ok) {
        const firstError = res.data?.errors?.[0]?.msg;
        throw new Error(
          firstError || res.message || "Failed to update profile",
        );
      }
      return res.data?.data;
    },
    onSuccess: (payload) => {
      syncSelfSessionFromUpdate(payload);
      queryClient.invalidateQueries({ queryKey: ["my-profile"] });
      queryClient.invalidateQueries({ queryKey: ["admins"] });
      queryClient.invalidateQueries({ queryKey: ["public-team"] });
      toast.success("Profile updated successfully");
    },
    onError: (err: Error) => toast.error(err.message || "Update failed"),
  });
};

export const useUpdateAdmin = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({
      id,
      data,
    }: {
      id: string;
      data: UpdateAdminInput;
    }) => {
      const formData = buildAdminFormData(data);
      const res = await put<{
        data?: { user?: Admin; token?: string | null };
        errors?: { msg: string }[];
      }>(`/api/admin/profiles/${id}`, formData);
      if (!res.ok) {
        const firstError = res.data?.errors?.[0]?.msg;
        throw new Error(firstError || res.message || "Failed to update admin");
      }
      return { id, payload: res.data?.data };
    },
    onSuccess: ({ id, payload }) => {
      const currentAdminId = getCurrentAdminId();
      if (currentAdminId && currentAdminId === id) {
        syncSelfSessionFromUpdate(payload);
        queryClient.invalidateQueries({ queryKey: ["my-profile"] });
      }
      queryClient.invalidateQueries({ queryKey: ["admins"] });
      queryClient.invalidateQueries({ queryKey: ["public-team"] });
      toast.success("Admin updated successfully");
    },
    onError: (err: Error) => toast.error(err.message || "Update failed"),
  });
};

export const useForgotPassword = () =>
  useMutation({
    mutationFn: async (email: string) => {
      const res = await post("/api/auth/forgot-password", {
        email,
        locale: "en",
      });
      if (!res.ok) {
        throw new Error(res.message || "Failed to send reset email");
      }
      return res;
    },
    onSuccess: () => {
      toast.success("Password reset link sent to your email");
    },
    onError: (err: Error) =>
      toast.error(err.message || "Could not send password reset email"),
  });

export const useRegisterAdmin = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (input: RegisterAdminInput) => {
      const formData = new FormData();
      formData.append("username", input.username);
      formData.append("nickname", input.nickname);
      formData.append("email", input.email);
      formData.append("password", input.password);
      formData.append("role", input.role);
      if (input.pic) formData.append("pic", input.pic);

      const res = await post("/api/admin/register", formData);
      if (!res.ok) {
        const errors = (res.data as { errors?: { msg: string }[] })?.errors;
        const firstError = errors?.[0]?.msg;
        throw new Error(
          firstError || res.message || "Failed to register admin",
        );
      }
      return res;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["admins"] });
      toast.success("Admin registered successfully");
    },
    onError: (err: Error) => toast.error(err.message || "Registration failed"),
  });
};

export const useDeleteAdmin = () => {
  const queryClient = useQueryClient();
  const router = useRouter();

  return useMutation({
    mutationFn: async (id: string) => {
      const currentAdminId = getCurrentAdminId();
      const res = await del<{ data?: { deletedSelf?: boolean } }>(
        `/api/admin/profiles/${id}`,
      );
      if (!res.ok) throw new Error(res.message || "Failed to delete admin");
      const deletedSelf =
        Boolean(res.data?.data?.deletedSelf) ||
        (currentAdminId !== null && currentAdminId === id);
      return { res, deletedSelf };
    },
    onSuccess: ({ deletedSelf }) => {
      if (deletedSelf) {
        clearAdminSession();
        queryClient.clear();
        toast.success("Your account was deleted. You have been signed out.");
        router.replace("/login");
        router.refresh();
        return;
      }
      queryClient.invalidateQueries({ queryKey: ["admins"] });
      toast.success("Admin deleted");
    },
    onError: (err: Error) => toast.error(err.message || "Delete failed"),
  });
};
