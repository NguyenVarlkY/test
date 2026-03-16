"use client";

import { useEffect } from "react";
import { useLocale } from "@/components/providers/LocaleProvider";

export function DocumentTitle() {
  const { t } = useLocale();
  useEffect(() => {
    document.title = t("app.title");
  }, [t]);
  return null;
}
