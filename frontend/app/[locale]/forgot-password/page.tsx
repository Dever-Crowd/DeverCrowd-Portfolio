"use client";

import { useState, type FormEvent } from "react";
import { useLocale, useTranslations } from "next-intl";
import { CheckCircle2, Loader2, Mail } from "lucide-react";
import { toast } from "sonner";
import { Link } from "@/i18n/navigation";
import AuthCardShell from "@/components/shared/AuthCardShell";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { post } from "@/data/api";

export default function ForgotPasswordPage() {
  const t = useTranslations("Auth");
  const locale = useLocale();

  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(false);
  const [submitted, setSubmitted] = useState(false);

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const cleanEmail = email.trim();
    if (!cleanEmail) return;

    setLoading(true);
    try {
      const res = await post("/api/auth/forgot-password", {
        email: cleanEmail,
        locale: locale === "ar" ? "ar" : "en",
      });

      if (res.ok) {
        setSubmitted(true);
      } else {
        toast.error(res.message || "Could not process request");
      }
    } catch {
      toast.error("Could not process request");
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthCardShell title={t("forgot_title")} subtitle={t("forgot_subtitle")}>
      {submitted ? (
        <div className="space-y-5 py-2 text-center">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-primary/15 text-primary">
            <CheckCircle2 className="h-6 w-6" />
          </div>
          <div className="space-y-2">
            <h2 className="text-base font-semibold text-foreground">
              {t("forgot_sent_title")}
            </h2>
            <p className="text-sm leading-relaxed text-muted-foreground">
              {t("forgot_sent_desc")}
            </p>
          </div>
          <Button asChild variant="outline" className="w-full">
            <Link href="/login">{t("back_to_login")}</Link>
          </Button>
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="email">{t("email")}</Label>
            <Input
              id="email"
              name="email"
              type="email"
              autoComplete="email"
              placeholder={t("email_placeholder")}
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              maxLength={120}
              required
            />
          </div>

          <Button type="submit" className="w-full gap-2" disabled={loading}>
            {loading ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Mail className="h-4 w-4" />
            )}
            {loading ? t("forgot_submitting") : t("forgot_submit")}
          </Button>

          <p className="pt-1 text-center text-xs text-muted-foreground">
            <Link
              href="/login"
              className="font-medium text-primary underline-offset-4 hover:underline"
            >
              {t("back_to_login")}
            </Link>
          </p>
        </form>
      )}
    </AuthCardShell>
  );
}
