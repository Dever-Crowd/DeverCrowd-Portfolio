
"use client";

import { useEffect, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { Eye, EyeOff, Loader2, Lock } from "lucide-react";
import { toast } from "sonner";
import { Link } from "@/i18n/navigation";
import AuthCardShell from "@/components/shared/AuthCardShell";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { get, post } from "@/data/api";
import {
  clearAdminSession,
  getAdminCookie,
  setAdminCookie,
  STORAGE_TOKEN_KEY,
} from "@/lib/auth";

export default function SignInPage() {
  const t = useTranslations("Auth");
  const router = useRouter();

  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [checkingSession, setCheckingSession] = useState(true);

  useEffect(() => {
    let cancelled = false;

    const checkSession = async () => {
      const existingToken = getAdminCookie(STORAGE_TOKEN_KEY);

      if (!existingToken) {
        setCheckingSession(false);
        return;
      }

      try {
        const res = await get("/api/auth/session");

        if (cancelled) return;

        if (res.ok) {
          router.replace("/admin");
          return;
        }

        clearAdminSession();
      } catch {
        if (!cancelled) {
          clearAdminSession();
        }
      }

      if (!cancelled) {
        setCheckingSession(false);
      }
    };

    checkSession();

    return () => {
      cancelled = true;
    };
  }, [router]);

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();

    const cleanUsername = username.trim();
    if (!cleanUsername || !password) return;

    setLoading(true);

    try {
      const res = await post<{ token?: string; username?: string }>(
        "/api/auth/login",
        {
          username: cleanUsername,
          password,
        },
      );

      if (res.ok && res.data?.token) {
        setAdminCookie(STORAGE_TOKEN_KEY, res.data.token);
        setAdminCookie("username", res.data.username || cleanUsername);

        toast.success(t("signed_in"));

        router.replace("/admin");
        router.refresh();
      } else {
        toast.error(res.message || t("invalid_credentials"));
      }
    } catch {
      toast.error(t("invalid_credentials"));
    } finally {
      setLoading(false);
    }
  };

  if (checkingSession) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  return (
    <AuthCardShell title={t("title")} subtitle={t("subtitle")}>
      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="space-y-2">
          <Label htmlFor="username">{t("username")}</Label>
          <Input
            id="username"
            name="username"
            autoComplete="username"
            placeholder={t("username_placeholder")}
            value={username}
            onChange={(e) => setUsername(e.target.value)}
            maxLength={64}
            required
          />
        </div>

        <div className="space-y-2">
          <div className="flex items-center justify-between gap-2">
            <Label htmlFor="password">{t("password")}</Label>
            <Link
              href="/forgot-password"
              className="text-xs font-medium text-primary underline-offset-4 hover:underline"
            >
              {t("forgot_link")}
            </Link>
          </div>

          <div className="relative">
            <Input
              id="password"
              name="password"
              type={showPassword ? "text" : "password"}
              autoComplete="current-password"
              placeholder={t("password_placeholder")}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              maxLength={128}
              className="pe-10"
              required
            />

            <button
              type="button"
              onClick={() => setShowPassword((prev) => !prev)}
              aria-label={
                showPassword ? t("hide_password") : t("show_password")
              }
              className="absolute inset-y-0 end-0 flex items-center px-3 text-muted-foreground transition hover:text-foreground"
            >
              {showPassword ? (
                <EyeOff className="h-4 w-4" />
              ) : (
                <Eye className="h-4 w-4" />
              )}
            </button>
          </div>
        </div>

        <Button
          type="submit"
          className="w-full gap-2"
          disabled={loading}
        >
          {loading ? (
            <Loader2 className="h-4 w-4 animate-spin" />
          ) : (
            <Lock className="h-4 w-4" />
          )}

          {loading ? t("submitting") : t("submit")}
        </Button>
      </form>
    </AuthCardShell>
  );
}
