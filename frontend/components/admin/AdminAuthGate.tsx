"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import { useQueryClient } from "@tanstack/react-query";
import {
  ADMIN_SESSION_CHECK_EVENT,
  clearAdminSession,
  getAdminCookie,
  STORAGE_TOKEN_KEY,
} from "@/lib/auth";
import { get } from "@/data/api";

export function AdminAuthGate({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const queryClient = useQueryClient();
  const [verified, setVerified] = useState(false);
  const checkingRef = useRef(false);

  const forceSignOut = useCallback(() => {
    clearAdminSession();
    queryClient.clear();
    setVerified(false);
    router.replace("/login");
  }, [queryClient, router]);

  const verifySession = useCallback(async () => {
    const token = getAdminCookie(STORAGE_TOKEN_KEY);
    if (!token) {
      forceSignOut();
      return;
    }

    if (checkingRef.current) return;
    checkingRef.current = true;

    try {
      const res = await get("/api/auth/session");
      if (res.ok) {
        setVerified(true);
      } else {
        forceSignOut();
      }
    } catch {
      forceSignOut();
    } finally {
      checkingRef.current = false;
    }
  }, [forceSignOut]);

  useEffect(() => {
    verifySession();
  }, [verifySession, pathname]);

  useEffect(() => {
    const handleSessionCheck = () => {
      verifySession();
    };
    window.addEventListener(ADMIN_SESSION_CHECK_EVENT, handleSessionCheck);
    return () => {
      window.removeEventListener(ADMIN_SESSION_CHECK_EVENT, handleSessionCheck);
    };
  }, [verifySession]);

  if (!verified) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-muted/30 p-6">
        <p className="text-sm text-muted-foreground">Checking session…</p>
      </div>
    );
  }

  return <>{children}</>;
}