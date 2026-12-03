"use client";
export const dynamic = "force-dynamic";

import { useEffect, useState } from "react";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Shield, Save, KeyRound, Mail, ListTodo } from "lucide-react";
import { AdminPageHeader } from "@/components/admin/AdminPageHeader";
import { AdminLoader } from "@/components/admin/AdminLoader";
import { AdminEmptyState } from "@/components/admin/AdminEmptyState";
import {
  useMyProfile,
  useUpdateMyProfile,
  useForgotPassword,
} from "@/hooks/useAdmins";
import { mediaUrl } from "@/lib/mediaUrl";
import { toast } from "sonner";

export default function AdminProfilePage() {
  const { data: profile, isLoading, isError } = useMyProfile();
  const updateMyProfile = useUpdateMyProfile();
  const forgotPassword = useForgotPassword();

  const [username, setUsername] = useState("");
  const [nickname, setNickname] = useState("");
  const [email, setEmail] = useState("");
  const [currentPassword, setCurrentPassword] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [picFile, setPicFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);

  useEffect(() => {
    if (!profile) return;
    setUsername(profile.username || "");
    setNickname(profile.nickname || "");
    setEmail(profile.email || "");
  }, [profile]);

  useEffect(() => {
    if (!picFile) {
      setPreviewUrl(null);
      return;
    }
    const url = URL.createObjectURL(picFile);
    setPreviewUrl(url);
    return () => URL.revokeObjectURL(url);
  }, [picFile]);

  const hasChanges = Boolean(
    profile &&
    (username.trim() !== (profile.username || "") ||
      nickname.trim() !== (profile.nickname || "") ||
      email.trim() !== (profile.email || "") ||
      Boolean(picFile) ||
      Boolean(password)),
  );

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!hasChanges) return;
    if (!username.trim() || !nickname.trim() || !email.trim()) {
      toast.error("Username, nickname, and email are required");
      return;
    }
    if (password && !currentPassword) {
      toast.error("Current password is required to set a new password");
      return;
    }
    if (password && password !== confirmPassword) {
      toast.error("Passwords do not match");
      return;
    }

    updateMyProfile.mutate(
      {
        username: username.trim(),
        nickname: nickname.trim(),
        email: email.trim(),
        currentPassword: password ? currentPassword : undefined,
        password: password || undefined,
        confirmPassword: password ? confirmPassword : undefined,
        pic: picFile,
      },
      {
        onSuccess: () => {
          setCurrentPassword("");
          setPassword("");
          setConfirmPassword("");
          setPicFile(null);
        },
      },
    );
  };

  if (isLoading) {
    return (
      <div className="p-8">
        <AdminLoader label="Loading your profile…" />
      </div>
    );
  }

  if (isError || !profile) {
    return (
      <div className="p-8">
        <AdminEmptyState
          title="Could not load profile"
          description="Please refresh the page or sign in again."
        />
      </div>
    );
  }

  const avatarSrc = previewUrl || mediaUrl(profile.pic);

  return (
    <div className="space-y-8 p-4 sm:p-6 lg:p-8">
      <AdminPageHeader
        title="My Profile"
        description="View and update your personal administrator details."
      />

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        {/* Summary Card */}
        <Card className="border-border lg:col-span-1">
          <CardHeader className="items-center text-center flex justify-center flex-col">
            <Avatar className="h-24 w-24 border border-border">
              <AvatarImage src={avatarSrc} alt={profile.nickname} />
              <AvatarFallback className="bg-primary/10 text-xl text-primary">
                {profile.nickname?.slice(0, 2).toUpperCase()}
              </AvatarFallback>
            </Avatar>
            <CardTitle className="mt-3 text-xl">{profile.nickname}</CardTitle>
            <CardDescription>@{profile.username}</CardDescription>
            <div className="pt-2">
              <Badge variant="outline" className="font-normal">
                <Shield className="mr-1 h-3 w-3" />
                {profile.role}
              </Badge>
            </div>
          </CardHeader>
          <CardContent className="space-y-4 border-t border-border pt-4 text-sm">
            <div className="flex items-center gap-2 text-muted-foreground">
              <Mail className="h-4 w-4 shrink-0" />
              <span className="truncate">{profile.email}</span>
            </div>
            <div className="space-y-1.5">
              <div className="flex items-center justify-between text-xs text-muted-foreground">
                <span className="flex items-center gap-1">
                  <ListTodo className="h-3.5 w-3.5" /> Tasks Progress
                </span>
                <span>
                  {profile.tasksDone}/{profile.tasksNumber}
                </span>
              </div>
              <div className="h-2 w-full overflow-hidden rounded-full bg-muted">
                <div
                  className="h-full rounded-full bg-primary transition-all"
                  style={{
                    width: `${
                      profile.tasksNumber === 0
                        ? 0
                        : Math.round(
                            (profile.tasksDone / profile.tasksNumber) * 100,
                          )
                    }%`,
                  }}
                />
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Edit Form */}
        <Card className="border-border lg:col-span-2">
          <CardHeader>
            <CardTitle className="text-lg">Edit Profile</CardTitle>
            <CardDescription>
              Update your account info, avatar, or password.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSubmit} className="space-y-5">
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div className="space-y-2">
                  <Label htmlFor="profile-username">Username</Label>
                  <Input
                    id="profile-username"
                    value={username}
                    onChange={(e) => setUsername(e.target.value)}
                    placeholder="john_doe"
                    required
                  />
                  <p className="text-xs text-muted-foreground">
                    5-20 chars, letters, numbers, underscores
                  </p>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="profile-nickname">Nickname</Label>
                  <Input
                    id="profile-nickname"
                    value={nickname}
                    onChange={(e) => setNickname(e.target.value)}
                    placeholder="John"
                    required
                  />
                  <p className="text-xs text-muted-foreground">
                    Letters only, no spaces
                  </p>
                </div>
              </div>

              <div className="space-y-2">
                <Label htmlFor="profile-email">Email</Label>
                <Input
                  id="profile-email"
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="john@devercrowd.com"
                  required
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="profile-pic">Profile Picture</Label>
                <Input
                  id="profile-pic"
                  type="file"
                  accept="image/*"
                  onChange={(e) => setPicFile(e.target.files?.[0] ?? null)}
                />
              </div>

              <div className="border-t border-border pt-4">
                <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2 text-sm font-medium text-foreground">
                    <KeyRound className="h-4 w-4 text-muted-foreground" />
                    Change Password (optional)
                  </div>
                  <Button
                    type="button"
                    variant="link"
                    size="sm"
                    className="h-auto p-0 text-xs cursor-pointer"
                    disabled={forgotPassword.isPending}
                    onClick={() => forgotPassword.mutate(profile.email)}
                  >
                    {forgotPassword.isPending
                      ? "Sending reset email…"
                      : "Forgot current password? Reset via email"}
                  </Button>
                </div>
                <div className="space-y-4">
                  <div className="space-y-2">
                    <Label htmlFor="profile-current-password">
                      Current Password
                    </Label>
                    <Input
                      id="profile-current-password"
                      type="password"
                      value={currentPassword}
                      onChange={(e) => setCurrentPassword(e.target.value)}
                      placeholder="Required when setting a new password"
                    />
                  </div>
                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    <div className="space-y-2">
                      <Label htmlFor="profile-password">New Password</Label>
                      <Input
                        id="profile-password"
                        type="password"
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        placeholder="Leave blank to keep current"
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="profile-confirm-password">
                        Confirm Password
                      </Label>
                      <Input
                        id="profile-confirm-password"
                        type="password"
                        value={confirmPassword}
                        onChange={(e) => setConfirmPassword(e.target.value)}
                        placeholder="Repeat new password"
                      />
                    </div>
                  </div>
                </div>
                <p className="mt-2 text-xs text-muted-foreground">
                  6-24 chars with uppercase, lowercase, number, and special
                  character.
                </p>
              </div>

              <div className="flex justify-end">
                <Button
                  type="submit"
                  className="gap-2"
                  disabled={!hasChanges || updateMyProfile.isPending}
                >
                  <Save className="h-4 w-4" />
                  {updateMyProfile.isPending ? "Saving…" : "Save changes"}
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
