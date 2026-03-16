"use client";

import { RequestDetailContainer } from "@/containers/requests/RequestDetailContainer";
import { useLocale } from "@/components/providers/LocaleProvider";

export default function RequestDetailPage() {
  const { t } = useLocale();
  return (
    <div className="space-y-6">
      <h2 className="text-xl font-semibold">{t("requests.requestDetails")}</h2>
      <RequestDetailContainer />
    </div>
  );
}

