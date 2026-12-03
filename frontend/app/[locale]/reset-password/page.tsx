"use client";

import { Suspense, useState, type FormEvent } from "react";
import { useSearchParams } from "next/navigation";
import { useTranslations } from "next-intl";
import { Eye, EyeOff, KeyRound, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { Link, useRouter } from "@/i18n/navigation";
import AuthCardShell from "@/components/shared/AuthCardShell";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { post } from "@/data/api";
import { clearAdminSession } from "@/lib/auth";

function isStrongPassword(password: string): boolean {
  return (
    password.length >= 8 &&
    password.length <= 64 &&
    /[A-Z]/.test(password) &&
    /[a-z]/.test(password) &&
    /[0-9]/.test(password) &&
    /[^a-zA-Z0-9]/.test(password)
  );
}

function ResetPasswordForm() {
  const t = useTranslations("Auth");
  const router = useRouter();
  const searchParams = useSearchParams();
  const token = (searchParams.get("token") || "").trim();

  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const tokenFormatValid = /^[a-fA-F0-9]{32,256}$/.test(token);

  if (!tokenFormatValid) {
    return (
      <div className="space-y-4 py-2 text-center">
        <p className="text-sm text-destructive">{t("reset_invalid_token")}</p>
        <Button asChild className="w-full">
          <Link href="/forgot-password">{t("request_new_link")}</Link>
        </Button>
      </div>
    );
  }

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setErrorMsg(null);

    if (!isStrongPassword(password)) {
      setErrorMsg(t("password_weak"));
      return;
    }

    if (password !== confirmPassword) {
      setErrorMsg(t("password_mismatch"));
      return;
    }

    setLoading(true);
    try {
      const res = await post("/api/auth/reset-password", {
        token,
        password,
        confirmPassword,
      });

      if (res.ok) {
        clearAdminSession();
        toast.success(t("reset_success"));
        router.replace("/login");
      } else {
        const msg = res.message || t("reset_invalid_token");
        setErrorMsg(msg);
        toast.error(msg);
      }
    } catch {
      toast.error(t("reset_invalid_token"));
    } finally {
      setLoading(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div className="space-y-2">
        <Label htmlFor="password">{t("new_password")}</Label>
        <div className="relative">
          <Input
            id="password"
            name="password"
            type={showPassword ? "text" : "password"}
            autoComplete="new-password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            maxLength={64}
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
        <p className="text-xs text-muted-foreground">{t("password_hint")}</p>
      </div>

      <div className="space-y-2">
        <Label htmlFor="confirmPassword">{t("confirm_password")}</Label>
        <Input
          id="confirmPassword"
          name="confirmPassword"
          type={showPassword ? "text" : "password"}
          autoComplete="new-password"
          value={confirmPassword}
          onChange={(e) => setConfirmPassword(e.target.value)}
          maxLength={64}
          required
        />
      </div>

      {errorMsg && <p className="text-sm text-destructive">{errorMsg}</p>}

      <Button type="submit" className="w-full gap-2" disabled={loading}>
        {loading ? (
          <Loader2 className="h-4 w-4 animate-spin" />
        ) : (
          <KeyRound className="h-4 w-4" />
        )}
        {loading ? t("reset_submitting") : t("reset_submit")}
      </Button>
    </form>
  );
}

export default function ResetPasswordPage() {
  const t = useTranslations("Auth");

  return (
    <AuthCardShell title={t("reset_title")} subtitle={t("reset_subtitle")}>
      <Suspense
        fallback={
          <div className="flex justify-center py-6 text-muted-foreground">
            <Loader2 className="h-5 w-5 animate-spin" />
          </div>
        }
      >
        <ResetPasswordForm />
      </Suspense>
    </AuthCardShell>
  );
}
