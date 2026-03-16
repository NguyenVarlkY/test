// app/error.tsx — bắt lỗi toàn app; hiển thị 400 hoặc 500 theo statusCode từ API / throw
"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { AlertTriangle, AlertCircle, RefreshCw, Home } from "lucide-react";
import { useLocale } from "@/components/providers/LocaleProvider";

type ErrorWithStatus = Error & { digest?: string; statusCode?: number };

export default function GlobalError({
  error,
  reset,
}: {
  error: ErrorWithStatus;
  reset: () => void;
}) {
  const router = useRouter();
  const { t } = useLocale();
  const statusCode = error?.statusCode;
  const is400 = statusCode === 400;

  useEffect(() => {
    console.error("Global error:", error);
  }, [error]);

  return (
    <div className="min-h-screen bg-background flex items-center justify-center p-4">
      <div className="max-w-md w-full bg-card rounded-2xl shadow-sm border p-8 text-center space-y-6">
        <div className="flex justify-center">
          <div
            className={`w-20 h-20 rounded-full flex items-center justify-center ${
              is400 ? "bg-amber-500/10" : "bg-destructive/10"
            }`}
          >
            {is400 ? (
              <AlertCircle className="w-10 h-10 text-amber-600 dark:text-amber-400" />
            ) : (
              <AlertTriangle className="w-10 h-10 text-destructive" />
            )}
          </div>
        </div>
        <div className="space-y-2">
          <h1 className="text-4xl font-bold text-foreground">
            {is400 ? "400" : "500"}
          </h1>
          <h2 className="text-xl font-semibold text-muted-foreground">
            {is400 ? t("errors.badRequestTitle") : t("errors.serverErrorTitle")}
          </h2>
          <p className="text-sm text-muted-foreground">
            {is400 ? t("errors.badRequestDesc") : t("errors.serverErrorDesc")}
          </p>
        </div>
        {process.env.NODE_ENV === "development" && error?.message && (
          <div className="bg-destructive/10 border border-destructive/20 rounded-lg p-3 text-left">
            <p className="text-xs font-mono text-destructive break-all">
              {error.message}
            </p>
          </div>
        )}
        <div className="flex flex-wrap gap-3 justify-center">
          <button
            type="button"
            onClick={() => (is400 ? router.back() : reset())}
            className="inline-flex items-center gap-2 px-4 py-2 border rounded-lg text-sm font-medium hover:bg-muted transition-colors"
          >
            <RefreshCw className="w-4 h-4" />
            {is400 ? t("common.back") : t("requests.tryAgain")}
          </button>
          <button
            type="button"
            onClick={() => router.push("/dashboard")}
            className="inline-flex items-center gap-2 px-4 py-2 bg-primary text-primary-foreground rounded-lg text-sm font-medium hover:bg-primary/90 transition-colors"
          >
            <Home className="w-4 h-4" />
            {t("common.homePage")}
          </button>
        </div>
      </div>
    </div>
  );
}