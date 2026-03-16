"use client";

import { useState, useRef } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { forgotPassword } from "@/lib/api/auth";
import { getApiErrorMessage } from "@/lib/api/client";
import { useToast } from "@/hooks/use-toast";
import { useLocale } from "@/components/providers/LocaleProvider";

export function ForgotPasswordContainer() {
  const emailRef = useRef<HTMLInputElement>(null);
  const [sent, setSent] = useState(false);
  const { toast } = useToast();
  const { t } = useLocale();

  const onSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const email = emailRef.current?.value?.trim() ?? "";
    if (!email) {
      toast({ title: t("auth.emailRequiredToast"), variant: "destructive" });
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      toast({ title: t("auth.invalidEmail"), variant: "destructive" });
      return;
    }
    try {
      await forgotPassword(email);
      setSent(true);
      toast({ title: t("auth.checkYourEmail"), description: t("auth.resetLinkSent") });
    } catch (err: unknown) {
      toast({
        title: t("auth.requestFailed"),
        description: getApiErrorMessage(err) ?? t("auth.tryAgain"),
        variant: "destructive",
      });
    }
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-gradient-to-br from-primary/5 to-background px-4 py-8">
      <Card className="w-full max-w-md shadow-lg">
        <CardHeader>
          <CardTitle className="text-center text-2xl">{t("auth.forgotPassword")}</CardTitle>
          <p className="text-center text-sm text-muted-foreground">
            {t("auth.forgotPasswordDesc")}
          </p>
        </CardHeader>
        <CardContent>
          {sent ? (
            <p className="text-center text-sm text-muted-foreground">
              {t("auth.resetLinkSentDetail")}
            </p>
          ) : (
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
              <Button type="submit" className="w-full">
                {t("auth.sendResetLink")}
              </Button>
            </form>
          )}
          <p className="mt-4 text-center text-sm text-muted-foreground">
            <a href="/login" className="font-medium text-primary hover:underline">
              {t("auth.backToSignIn")}
            </a>
          </p>
        </CardContent>
      </Card>
    </div>
  );
}
