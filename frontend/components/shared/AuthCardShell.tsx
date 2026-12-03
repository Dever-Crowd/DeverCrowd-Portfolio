"use client";

import type { ReactNode } from "react";
import { Toaster } from "sonner";
import { useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import { Code2 } from "lucide-react";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

interface AuthCardShellProps {
  title: string;
  subtitle: string;
  children: ReactNode;
}

export default function AuthCardShell({
  title,
  subtitle,
  children,
}: AuthCardShellProps) {
  const t = useTranslations("Auth");

  return (
    <>
      <Toaster richColors position="top-right" closeButton />
      <section className="relative flex min-h-screen flex-col items-center justify-center overflow-hidden px-4 pb-16 pt-28">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 opacity-60"
          style={{
            background:
              "radial-gradient(ellipse 65% 45% at 50% 28%, rgba(168, 188, 168, 0.14), transparent 72%)",
          }}
        />

        <div className="relative z-10 w-full max-w-md">
          <div className="mb-6 flex justify-center">
            <Link
              href="/"
              className="inline-flex items-center gap-2 text-lg font-bold tracking-tight text-foreground"
            >
              <Code2 className="h-7 w-7 text-primary" aria-hidden />
              <span>DeverCrowd</span>
            </Link>
          </div>

          <Card className="border-border bg-card/90 shadow-2xl backdrop-blur-md">
            <CardHeader className="space-y-1.5 text-center">
              <CardTitle className="text-2xl font-bold tracking-tight">
                {title}
              </CardTitle>
              <CardDescription className="text-sm text-muted-foreground">
                {subtitle}
              </CardDescription>
            </CardHeader>
            <CardContent>{children}</CardContent>
          </Card>

          <p className="mt-6 text-center text-xs text-muted-foreground">
            <Link
              href="/"
              className="underline-offset-4 transition hover:text-foreground hover:underline"
            >
              {t("back_home")}
            </Link>
          </p>
        </div>
      </section>
    </>
  );
}
