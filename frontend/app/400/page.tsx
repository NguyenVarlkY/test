"use client";

import Link from "next/link";
import { AlertCircle, Home, RefreshCw } from "lucide-react";
import { useLocale } from "@/components/providers/LocaleProvider";

export default function BadRequestPage() {
  const { t } = useLocale();
  return (
    <div className="min-h-screen bg-background flex items-center justify-center p-4">
      <div className="max-w-md w-full bg-card rounded-2xl shadow-sm border p-8 text-center space-y-6">
        <div className="flex justify-center">
          <div className="w-20 h-20 bg-amber-500/10 rounded-full flex items-center justify-center">
            <AlertCircle className="w-10 h-10 text-amber-600 dark:text-amber-400" />
          </div>
        </div>
        <div className="space-y-2">
          <h1 className="text-4xl font-bold text-foreground">400</h1>
          <h2 className="text-xl font-semibold text-muted-foreground">{t("errors.badRequestTitle")}</h2>
          <p className="text-sm text-muted-foreground">{t("errors.badRequestDesc")}</p>
        </div>
        <div className="flex flex-wrap gap-3 justify-center">
          <button
            type="button"
            onClick={() => window.history.back()}
            className="inline-flex items-center gap-2 px-4 py-2 border rounded-lg text-sm font-medium hover:bg-muted transition-colors"
          >
            <RefreshCw className="w-4 h-4" />
            {t("common.back")}
          </button>
          <Link
            href="/dashboard"
            className="inline-flex items-center gap-2 px-4 py-2 bg-primary text-primary-foreground rounded-lg text-sm font-medium hover:bg-primary/90 transition-colors"
          >
            <Home className="w-4 h-4" />
            {t("common.homePage")}
          </Link>
        </div>
      </div>
    </div>
  );
}
