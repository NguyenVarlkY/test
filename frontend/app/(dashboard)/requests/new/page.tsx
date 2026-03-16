"use client";

import { RequestFormContainer } from "@/containers/requests/RequestFormContainer";
import { useLocale } from "@/components/providers/LocaleProvider";

export default function NewRequestPage() {
  const { t } = useLocale();
  return (
    <div className="space-y-6">
      <h2 className="text-xl font-semibold">{t("requestForm.newRequestPage")}</h2>
      <RequestFormContainer />
    </div>
  );
}

