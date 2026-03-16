"use client";

import { useState, useRef } from "react";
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
import { register as registerApi } from "@/lib/api/auth";
import { getApiErrorMessage } from "@/lib/api/client";
import { toast } from "@/hooks/use-toast";
import { useLocale } from "@/components/providers/LocaleProvider";

export function RegisterContainer() {
  const router = useRouter();
  const { t } = useLocale();
  const fullNameRef = useRef<HTMLInputElement>(null);
  const emailRef = useRef<HTMLInputElement>(null);
  const passwordRef = useRef<HTMLInputElement>(null);
  const confirmPasswordRef = useRef<HTMLInputElement>(null);

  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const onSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const fullName = fullNameRef.current?.value?.trim() ?? "";
    const email = emailRef.current?.value?.trim() ?? "";
    const password = passwordRef.current?.value ?? "";
    const confirmPassword = confirmPasswordRef.current?.value ?? "";
    if (!fullName) {
      setError(t("auth.fullNameRequired"));
      return;
    }
    if (!email) {
      setError(t("auth.emailRequired"));
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      setError(t("auth.invalidEmail"));
      return;
    }
    if (password.length < 6) {
      setError(t("auth.passwordMin6"));
      return;
    }
    if (password !== confirmPassword) {
      setError(t("auth.passwordsMustMatch"));
      return;
    }
    setLoading(true);
    setError("");
    try {
      await registerApi({ fullName, email, password });
      toast({ title: "Registration successful", description: "You can sign in now." });
      router.push("/login");
    } catch (err: unknown) {
      const message = getApiErrorMessage(err) ?? "Registration failed";
      setError(message);
      toast({ title: "Registration failed", description: message, variant: "destructive" });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-primary/5 to-background px-4 py-8">
      <div className="mx-auto flex max-w-5xl flex-col items-center justify-center gap-10 md:flex-row-reverse">
        <div className="hidden flex-1 flex-col gap-4 md:flex">
          <p className="text-sm font-semibold uppercase tracking-wide text-primary">
            {t("auth.createAccount")}
          </p>
          <h1 className="text-3xl font-semibold leading-snug text-foreground md:text-4xl">
            {t("auth.getStartedSubtitle")}
          </h1>
          <p className="max-w-md text-sm text-muted-foreground">
            {t("auth.registerSubtitle")}
          </p>
        </div>

        <div className="w-full max-w-md flex-1">
          <Card className="shadow-lg">
            <CardHeader>
              <CardTitle className="text-center text-2xl font-semibold">
                {t("auth.register")}
              </CardTitle>
            </CardHeader>
            <CardContent>
              <form onSubmit={onSubmit} className="space-y-4">
                <div className="space-y-1">
                  <Label>{t("auth.fullName")}</Label>
                  <Input ref={fullNameRef} placeholder={t("auth.fullNamePlaceholder")} autoComplete="name" defaultValue="" />
                </div>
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
                  <Input ref={passwordRef} type="password" autoComplete="new-password" defaultValue="" />
                </div>
                <div className="space-y-1">
                  <Label>{t("auth.confirmPassword")}</Label>
                  <Input ref={confirmPasswordRef} type="password" autoComplete="new-password" defaultValue="" />
                </div>
                {error && <p className="text-sm text-red-500">{error}</p>}
                <Button type="submit" className="w-full" disabled={loading}>
                  {loading ? t("auth.registering") : t("auth.register")}
                </Button>
                <p className="text-center text-sm text-muted-foreground">
                  {t("auth.haveAccount")}{" "}
                  <a href="/login" className="font-medium text-primary hover:underline">
                    {t("auth.signIn")}
                  </a>
                </p>
              </form>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
