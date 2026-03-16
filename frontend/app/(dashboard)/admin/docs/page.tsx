"use client";

import { AdminDocsContainer } from "@/containers/admin/AdminDocsContainer";
import { ModuleAuditLog } from "@/components/ModuleAuditLog";
import { useLocale } from "@/components/providers/LocaleProvider";

export default function AdminDocsPage() {
  const { t } = useLocale();
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl font-semibold">{t("adminDocs.pageTitle")}</h1>
        <p className="text-sm text-muted-foreground">
          {t("adminDocs.pageSubtitle")}
        </p>
      </div>
      <AdminDocsContainer />
      <ModuleAuditLog targetType="DOC" />
    </div>
  );
}
