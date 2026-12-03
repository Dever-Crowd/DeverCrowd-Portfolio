import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useRouter } from "next/navigation";
import { get, post, del } from "@/data/api";
import { clearAdminSession, getCurrentAdminId } from "@/lib/auth";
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

export const useAdmins = () =>
    useQuery({
        queryKey: ["admins"],
        queryFn: async () => {
            const res = await get<{  admins: Admin[]  }>("/api/admin/profiles");
            if (!res.ok) throw new Error(res.message || "Failed to load admins");
            return res.data?.admins ?? [];
        },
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
                throw new Error(firstError || res.message || "Failed to register admin");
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
                `/api/admin/profiles/${id}`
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