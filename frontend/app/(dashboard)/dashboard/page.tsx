"use client";

import { RequestListContainer } from "@/containers/requests/RequestListContainer";
import { DashboardStats } from "@/containers/dashboard/DashboardStats";
import { useLocale } from "@/components/providers/LocaleProvider";

export default function DashboardPage() {
  const { t } = useLocale();
  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-xl font-semibold">{t("dashboard.title")}</h2>
        <p className="text-sm text-muted-foreground">
          {t("dashboard.subtitle")}
        </p>
      </div>
      <DashboardStats />
      <RequestListContainer />
    </div>
  );
}

