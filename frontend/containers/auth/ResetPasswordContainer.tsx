"use client";

import { useState, useRef, Suspense } from "react";
import { useSearchParams, useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { resetPassword } from "@/lib/api/auth";
import { getApiErrorMessage } from "@/lib/api/client";
import { useToast } from "@/hooks/use-toast";
import { useLocale } from "@/components/providers/LocaleProvider";

function ResetPasswordForm() {
  const searchParams = useSearchParams();
  const token = searchParams.get("token") ?? "";
  const router = useRouter();
  const { toast } = useToast();
  const { t } = useLocale();
  const newPasswordRef = useRef<HTMLInputElement>(null);
  const confirmPasswordRef = useRef<HTMLInputElement>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const onSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!token) {
      toast({ title: t("auth.invalidLink"), description: t("auth.missingToken"), variant: "destructive" });
      return;
    }
    const newPassword = newPasswordRef.current?.value ?? "";
    const confirmPassword = confirmPasswordRef.current?.value ?? "";
    if (newPassword.length < 6) {
      setError(t("auth.atLeast6Chars"));
      return;
    }
    if (newPassword !== confirmPassword) {
      setError(t("auth.passwordsMustMatch"));
      return;
    }
    setError("");
    setLoading(true);
    try {
      await resetPassword({ token, newPassword });
      toast({ title: t("auth.passwordUpdated"), description: t("auth.youCanSignIn") });
      router.replace("/login");
    } catch (err: unknown) {
      toast({
        title: t("auth.resetFailed"),
        description: getApiErrorMessage(err) ?? t("auth.invalidOrExpiredLink"),
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  if (!token) {
    return (
      <Card className="w-full max-w-md shadow-lg">
        <CardContent className="pt-6">
          <p className="text-center text-sm text-muted-foreground">
            {t("auth.invalidOrExpiredResetLink")}
          </p>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className="w-full max-w-md shadow-lg">
      <CardHeader>
        <CardTitle className="text-center text-2xl">{t("auth.setNewPassword")}</CardTitle>
      </CardHeader>
      <CardContent>
        <form onSubmit={onSubmit} className="space-y-4">
          <div className="space-y-1">
            <Label>{t("auth.newPassword")}</Label>
            <Input
              ref={newPasswordRef}
              type="password"
              autoComplete="new-password"
              defaultValue=""
            />
          </div>
          <div className="space-y-1">
            <Label>{t("auth.confirmPassword")}</Label>
            <Input
              ref={confirmPasswordRef}
              type="password"
              autoComplete="new-password"
              defaultValue=""
            />
          </div>
          {error && <p className="text-sm text-red-500">{error}</p>}
          <Button type="submit" className="w-full" disabled={loading}>
            {loading ? t("auth.updating") : t("auth.updatePassword")}
          </Button>
        </form>
        <p className="mt-4 text-center text-sm text-muted-foreground">
          <a href="/login" className="font-medium text-primary hover:underline">
            {t("auth.backToSignIn")}
          </a>
        </p>
      </CardContent>
    </Card>
  );
}

function LoadingFallback() {
  const { t } = useLocale();
  return <div className="text-muted-foreground">{t("auth.loading")}</div>;
}

export function ResetPasswordContainer() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-gradient-to-br from-primary/5 to-background px-4 py-8">
      <Suspense fallback={<LoadingFallback />}>
        <ResetPasswordForm />
      </Suspense>
    </div>
  );
}
