"use client";

import { useCallback, useEffect, useState } from "react";
import { useAuth } from "@/components/providers/AuthProvider";
import { useLocale } from "@/components/providers/LocaleProvider";
import { useRouter } from "next/navigation";
import { getAdminAuditLogs, type AuditLogItem, type Paginated } from "@/lib/api/admin";
import { useToast } from "@/hooks/use-toast";
import { getApiErrorMessage } from "@/lib/api/client";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { ChevronDown, ChevronUp } from "lucide-react";

const INITIAL_SIZE = 10;
const PAGE_SIZE = 10;

function formatDate(iso: string): string {
  if (!iso) return "—";
  return new Date(iso).toLocaleString(undefined, { dateStyle: "short", timeStyle: "short" });
}

function AuditLogDetailRow({
  row,
  t,
}: {
  row: AuditLogItem;
  t: (k: string) => string;
}) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const hasExtra = !!(row.ipAddress || row.userAgent || (row.details && row.details.length > 80));
  return (
    <>
      <TableRow>
        <TableCell className="whitespace-nowrap text-muted-foreground text-sm">
          {formatDate(row.createdAt)}
        </TableCell>
        <TableCell className="font-medium text-sm">{row.actionType}</TableCell>
        <TableCell className="text-sm">{row.actorEmail ?? "—"}</TableCell>
        <TableCell className="text-sm">{row.targetType ?? "—"}</TableCell>
        <TableCell>
          {row.targetType === "REQUEST" ? (
            <Button
              variant="link"
              className="h-auto p-0 text-primary text-sm"
              onClick={() => router.push(`/requests/${row.targetId}`)}
            >
              {row.targetId}
            </Button>
          ) : (
            <span className="font-mono text-sm">{row.targetId ?? "—"}</span>
          )}
        </TableCell>
        <TableCell className="max-w-[240px]">
          {hasExtra ? (
            <button
              type="button"
              className="text-left text-muted-foreground text-sm hover:underline truncate block max-w-full"
              title={row.details ?? ""}
              onClick={() => setOpen((o) => !o)}
            >
              {row.details ? (row.details.length > 50 ? `${row.details.slice(0, 50)}…` : row.details) : "—"}
              {open ? <ChevronUp className="inline h-3 w-3 ml-0.5" /> : <ChevronDown className="inline h-3 w-3 ml-0.5" />}
            </button>
          ) : (
            <span className="text-muted-foreground text-sm truncate block" title={row.details ?? ""}>{row.details ?? "—"}</span>
          )}
        </TableCell>
      </TableRow>
      {hasExtra && open && (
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

export function AdminAuditLogsContainer() {
  const { user, isInitialized, isAuthenticated } = useAuth();
  const { t } = useLocale();
  const router = useRouter();
  const { toast } = useToast();
  const [content, setContent] = useState<AuditLogItem[]>([]);
  const [nextPage, setNextPage] = useState(0);
  const [totalElements, setTotalElements] = useState(0);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);

  const loadPage = useCallback(
    async (page: number, append: boolean) => {
      if (append) setLoadingMore(true);
      else setLoading(true);
      try {
        const res = await getAdminAuditLogs({ page, size: PAGE_SIZE });
        const list = res?.content ?? [];
        setTotalElements(res?.totalElements ?? 0);
        if (append) {
          setContent((prev) => (page === 0 ? list : [...prev, ...list]));
        } else {
          setContent(list);
        }
        setNextPage(page + 1);
      } catch (err) {
        toast({
          title: t("adminAuditLogs.error") ?? "Lỗi",
          description: getApiErrorMessage(err) ?? "Không tải được nhật ký.",
          variant: "destructive",
        });
        if (!append) setContent([]);
      } finally {
        setLoading(false);
        setLoadingMore(false);
      }
    },
    [toast, t],
  );

  useEffect(() => {
    if (!isInitialized || !isAuthenticated || user?.role !== "ADMIN" || !user?.superAdmin) {
      if (user != null && (user.role !== "ADMIN" || !user.superAdmin)) router.replace("/dashboard");
      return;
    }
    loadPage(0, false);
  }, [isInitialized, isAuthenticated, user?.role, user?.superAdmin, user, router]);

  const handleViewMore = () => {
    loadPage(nextPage, true);
  };

  if (user?.role !== "ADMIN" || !user?.superAdmin) return null;

  const hasMore = content.length < totalElements;

  return (
    <Card>
      <CardHeader>
        <CardTitle>{t("adminAuditLogs.title") ?? "Nhật ký hệ thống (Audit log)"}</CardTitle>
        <p className="text-sm text-muted-foreground">
          {t("adminAuditLogs.subtitle") ?? "Mọi thao tác quan trọng được ghi lại theo thời gian."}
        </p>
      </CardHeader>
      <CardContent>
        {loading ? (
          <div className="py-8 text-center text-muted-foreground">{t("common.loading") ?? "Đang tải..."}</div>
        ) : (
          <>
            <div className="overflow-x-auto rounded-md border">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>{t("adminAuditLogs.time") ?? "Thời gian"}</TableHead>
                    <TableHead>{t("adminAuditLogs.action") ?? "Hành động"}</TableHead>
                    <TableHead>{t("adminAuditLogs.actor") ?? "Người thực hiện"}</TableHead>
                    <TableHead>{t("adminAuditLogs.targetType") ?? "Đối tượng"}</TableHead>
                    <TableHead>{t("adminAuditLogs.targetId") ?? "ID"}</TableHead>
                    <TableHead>{t("adminAuditLogs.details") ?? "Chi tiết"}</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {content.length === 0 ? (
                    <TableRow>
                      <TableCell colSpan={6} className="text-center text-muted-foreground py-8">
                        {t("adminAuditLogs.empty") ?? "Chưa có bản ghi."}
                      </TableCell>
                    </TableRow>
                  ) : (
                    content.map((row) => (
                      <AuditLogDetailRow key={row.id} row={row} t={t} />
                    ))
                  )}
                </TableBody>
              </Table>
            </div>
            {hasMore && content.length > 0 && (
              <div className="mt-4 flex justify-center">
                <Button
                  variant="outline"
                  size="sm"
                  disabled={loadingMore}
                  onClick={handleViewMore}
                >
                  {loadingMore ? t("common.loading") : (t("adminAuditLogs.viewMore") ?? "Xem thêm")}
                </Button>
              </div>
            )}
          </>
        )}
      </CardContent>
    </Card>
  );
}
