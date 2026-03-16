"use client";

import { useSearchParams } from "next/navigation";
import { RequestListContainer } from "@/containers/requests/RequestListContainer";
import { useLocale } from "@/components/providers/LocaleProvider";
import type { RequestStatus } from "@/lib/api/requests";

export default function RequestsPage() {
  const { t } = useLocale();
  const searchParams = useSearchParams();
  const modeParam = searchParams.get("mode");
  const statusParam = searchParams.get("status");
  const initialMode = modeParam === "mine" ? "mine" : "all";
  const initialStatus = (statusParam as RequestStatus | null) ?? null;

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-xl font-semibold">{t("requests.title")}</h2>
        <p className="text-sm text-muted-foreground">
          {t("requests.subtitle")}
        </p>
      </div>
      <RequestListContainer initialMode={initialMode} initialStatus={initialStatus} />
    </div>
  );
}

