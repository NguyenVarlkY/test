"use client";

import { useCallback, useEffect, useState } from "react";
import { useAuth } from "@/components/providers/AuthProvider";
import { useLocale } from "@/components/providers/LocaleProvider";
import { getAdminAuditLogs, type AuditLogItem, type Paginated } from "@/lib/api/admin";
import { getDelegationAuditLogs } from "@/lib/api/delegations";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { ChevronDown, ChevronUp } from "lucide-react";

function formatDate(iso: string): string {
  if (!iso) return "—";
  return new Date(iso).toLocaleString(undefined, { dateStyle: "short", timeStyle: "short" });
}

const TITLE_KEYS: Record<string, string> = {
  WORKFLOW: "adminAuditLogs.titleWorkflow",
  DOC: "adminAuditLogs.titleDoc",
  USER: "adminAuditLogs.titleUser",
  DELEGATION: "adminAuditLogs.titleDelegation",
};

const INITIAL_SIZE = 5;
const LOAD_MORE_SIZE = 25;

interface ModuleAuditLogProps {
  targetType: "WORKFLOW" | "DOC" | "USER" | "DELEGATION";
  title?: string;
  size?: number;
}

export function ModuleAuditLog({ targetType, title, size: sizeProp }: ModuleAuditLogProps) {
  const { user } = useAuth();
  const { t } = useLocale();
  const [data, setData] = useState<Paginated<AuditLogItem> | null>(null);
  const [loading, setLoading] = useState(true);
  const [showMore, setShowMore] = useState(false);
  const fetchSize = showMore ? LOAD_MORE_SIZE : INITIAL_SIZE;

  const isDelegation = targetType === "DELEGATION";
  const canViewAdmin = user?.role === "ADMIN" && user?.superAdmin;
  const canView = isDelegation ? !!user : canViewAdmin;

  const load = useCallback(() => {
    if (!canView) return;
    setLoading(true);
    const params = { page: 0, size: fetchSize };
    if (isDelegation && !canViewAdmin) {
      getDelegationAuditLogs(params).then(setData).catch(() => setData(null)).finally(() => setLoading(false));
    } else {
      getAdminAuditLogs({ ...params, targetType }).then(setData).catch(() => setData(null)).finally(() => setLoading(false));
    }
  }, [canView, canViewAdmin, isDelegation, targetType, fetchSize]);

  useEffect(() => {
    if (!canView) return;
    load();
  }, [canView, targetType, fetchSize, load]);

  if (!canView) return null;

  const content = data?.content ?? [];
  const totalElements = data?.totalElements ?? 0;
  const hasMore = !loading && totalElements > content.length;
  const displayTitle = title ?? (TITLE_KEYS[targetType] ? t(TITLE_KEYS[targetType]) : "Audit log");

  return (
    <Card>
      <CardHeader className="pb-2">
        <CardTitle className="text-base">{displayTitle}</CardTitle>
      </CardHeader>
      <CardContent>
        {loading ? (
          <div className="py-4 text-center text-sm text-muted-foreground">{t("common.loading")}</div>
        ) : content.length === 0 ? (
          <p className="py-4 text-center text-sm text-muted-foreground">
            {targetType === "DOC" ? (t("adminAuditLogs.emptyDoc") ?? "Chưa có thao tác nào với tài liệu. Tạo, sửa, bật/tắt hoặc xóa tài liệu để xem nhật ký.") : t("adminAuditLogs.empty")}
          </p>
        ) : (
          <>
            <div className="overflow-x-auto rounded-md border">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead className="whitespace-nowrap">{t("adminAuditLogs.time")}</TableHead>
                    <TableHead className="whitespace-nowrap">{t("adminAuditLogs.action")}</TableHead>
                    <TableHead className="whitespace-nowrap">{t("adminAuditLogs.actor")}</TableHead>
                    <TableHead className="whitespace-nowrap">{t("adminAuditLogs.targetType")}</TableHead>
                    <TableHead className="whitespace-nowrap">{t("adminAuditLogs.targetId")}</TableHead>
                    <TableHead className="whitespace-nowrap">{t("adminAuditLogs.details")}</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {content.map((row) => (
                    <AuditLogRow key={row.id} row={row} t={t} formatDate={formatDate} />
                  ))}
                </TableBody>
              </Table>
            </div>
            {!showMore && totalElements > INITIAL_SIZE && (
              <Button
                variant="outline"
                size="sm"
                className="mt-3 w-full"
                onClick={() => setShowMore(true)}
              >
                {t("adminAuditLogs.viewMore") ?? "Xem thêm"}
              </Button>
            )}
          </>
        )}
      </CardContent>
    </Card>
  );
}

function AuditLogRow({
  row,
  t,
  formatDate,
}: {
  row: AuditLogItem;
  t: (k: string) => string;
  formatDate: (iso: string) => string;
}) {
  const [open, setOpen] = useState(false);
  const hasDetail = !!(row.ipAddress || row.userAgent || (row.details && row.details.length > 80));
  return (
    <>
      <TableRow>
        <TableCell className="whitespace-nowrap text-muted-foreground text-xs">
          {formatDate(row.createdAt)}
        </TableCell>
        <TableCell className="font-medium text-sm">{row.actionType}</TableCell>
        <TableCell className="text-sm">{row.actorEmail ?? "—"}</TableCell>
        <TableCell className="text-xs">{row.targetType ?? "—"}</TableCell>
        <TableCell className="max-w-[120px] truncate text-xs font-mono">{row.targetId ?? "—"}</TableCell>
        <TableCell className="max-w-[200px]">
          {hasDetail ? (
            <button
              type="button"
              className="text-left text-muted-foreground text-xs hover:underline truncate block max-w-full"
              title={row.details ?? ""}
              onClick={() => setOpen((o) => !o)}
            >
              {row.details ? (row.details.length > 60 ? `${row.details.slice(0, 60)}…` : row.details) : "—"}
              {open ? <ChevronUp className="inline h-3 w-3 ml-0.5" /> : <ChevronDown className="inline h-3 w-3 ml-0.5" />}
            </button>
          ) : (
            <span className="text-muted-foreground text-xs truncate block" title={row.details ?? ""}>{row.details ?? "—"}</span>
          )}
        </TableCell>
      </TableRow>
      {hasDetail && open && (
        <TableRow>
          <TableCell colSpan={6} className="bg-muted/40 text-xs text-muted-foreground py-2">
            <div className="space-y-1">
              {row.details && <p><span className="font-medium">{t("adminAuditLogs.details")}:</span> {row.details}</p>}
              {row.ipAddress && <p><span className="font-medium">{t("adminAuditLogs.ipAddress")}:</span> {row.ipAddress}</p>}
              {row.userAgent && <p><span className="font-medium">{t("adminAuditLogs.userAgent")}:</span> <span className="break-all">{row.userAgent}</span></p>}
            </div>
          </TableCell>
        </TableRow>
      )}
    </>
  );
}
