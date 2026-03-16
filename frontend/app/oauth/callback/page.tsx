"use client";

import { useSearchParams } from "next/navigation";
import { useRouter } from "next/navigation";
import { useEffect, Suspense } from "react";
import { useAuth } from "@/components/providers/AuthProvider";
import { getCurrentUser } from "@/lib/api/users";
import type { AuthUser } from "@/lib/api/auth";

export default function OAuthCallbackPage() {
  return (
    <Suspense fallback={<div className="p-8 text-center">Signing you in...</div>}>
      <OAuthCallback />
    </Suspense>
  );
}

function OAuthCallback() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const { login } = useAuth();

  useEffect(() => {
    const token = searchParams.get("token");
    const error = searchParams.get("error");
    if (error) {
      router.replace("/login?error=" + encodeURIComponent(error));
      return;
    }
    if (!token) {
      router.replace("/login");
      return;
    }
    if (typeof window !== "undefined") {
      window.localStorage.setItem("auth_token", token);
    }
    getCurrentUser()
      .then((user) => {
        const authUser: AuthUser = {
          email: user.email,
          fullName: user.fullName,
          role: user.role,
          token,
        };
        login(authUser);
        router.replace("/dashboard");
      })
      .catch(() => {
        if (typeof window !== "undefined") {
          window.localStorage.removeItem("auth_token");
        }
        router.replace("/login?error=invalid_token");
      });
  }, [searchParams, router, login]);

  return (
    <div className="flex min-h-screen items-center justify-center">
      <p className="text-muted-foreground">Signing you in...</p>
    </div>
  );
}
