"use client";

import { useState, useEffect, useRef } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { hasAdmin, login as loginApi } from "@/lib/api/auth";
import { getApiErrorMessage } from "@/lib/api/client";
import { useAuth } from "@/components/providers/AuthProvider";
import { useLocale } from "@/components/providers/LocaleProvider";
import { toast } from "@/hooks/use-toast";

export function LoginContainer() {
  const router = useRouter();
  const { login } = useAuth();
  const { t } = useLocale();
  const emailRef = useRef<HTMLInputElement>(null);
  const passwordRef = useRef<HTMLInputElement>(null);

  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [allowRegister, setAllowRegister] = useState<boolean | null>(null);

  useEffect(() => {
    if (typeof window === "undefined") return;
    if (window.location.search?.length > 0) {
      window.history.replaceState({}, "", window.location.pathname);
    }
    hasAdmin()
      .then((v) => setAllowRegister(!v))
      .catch(() => setAllowRegister(true));
  }, []);

  const onSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const email = emailRef.current?.value?.trim() ?? "";
    const password = passwordRef.current?.value ?? "";
    if (!email) {
      setError(t("auth.emailRequired"));
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      setError(t("auth.invalidEmail"));
      return;
    }
    if (!password) {
      setError(t("auth.passwordRequired"));
      return;
    }
    setLoading(true);
    setError("");
    try {
      const user = await loginApi({ email, password });
      login(user);
      toast({ title: t("auth.signedIn"), description: t("auth.welcome", { name: user.fullName }) });
      router.push("/dashboard");
    } catch (err: unknown) {
      const message = getApiErrorMessage(err) ?? t("auth.loginFailed");
      setError(message);
      toast({ title: t("auth.loginFailed"), description: message, variant: "destructive" });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-primary/5 to-background px-4 py-8">
      <div className="mx-auto flex max-w-5xl flex-col items-center justify-center gap-10 md:flex-row">
        <div className="hidden flex-1 flex-col gap-4 md:flex">
          {/* eslint-disable-next-line @next/next/no-img-element -- static logo asset */}
          <img src="/boostech-logo.svg" alt="Boostech" className="h-10 w-auto" />
          <p className="text-sm font-semibold uppercase tracking-wide text-primary">
            {t("auth.approvalManagement")}
          </p>
          <h1 className="text-3xl font-semibold leading-snug text-foreground md:text-4xl">
            {t("auth.signInTitle")}
          </h1>
          <p className="max-w-md text-sm text-muted-foreground">
            {t("auth.signInSubtitle")}
          </p>
        </div>

        <div className="w-full max-w-md flex-1">
          <Card className="shadow-lg">
            <CardHeader>
              <div className="flex justify-center">
                {/* eslint-disable-next-line @next/next/no-img-element -- static logo asset */}
                <img src="/boostech-logo.svg" alt="Boostech" className="h-8 w-auto" />
              </div>
              <CardTitle className="text-center text-2xl font-semibold">
                {t("auth.signIn")}
              </CardTitle>
            </CardHeader>
            <CardContent>
              <form onSubmit={onSubmit} className="space-y-4">
                <div className="space-y-1">
                  <Label>{t("auth.email")}</Label>
                  <Input
                    ref={emailRef}
                    type="email"
                    placeholder={t("auth.emailPlaceholder")}
                    autoComplete="email"
                    defaultValue=""
                  />
                </div>
                <div className="space-y-1">
                  <Label>{t("auth.password")}</Label>
                  <Input
                    ref={passwordRef}
                    type="password"
                    autoComplete="current-password"
                    defaultValue=""
                  />
                </div>
                {error && <p className="text-sm text-red-500">{error}</p>}
                <Button type="submit" className="w-full" disabled={loading}>
                  {loading ? t("auth.signingIn") : t("auth.signIn")}
                </Button>
                {allowRegister && (
                  <p className="text-center text-sm text-muted-foreground">
                    {t("auth.noAccount")}{" "}
                    <a href="/register" className="font-medium text-primary hover:underline">
                      {t("auth.register")}
                    </a>
                  </p>
                )}
              </form>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
