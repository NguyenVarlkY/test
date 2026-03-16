"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import {
  getPendingSteps,
  getNearDeadlineRequests,
  type ApprovalStep,
  type RequestResponse,
} from "@/lib/api/requests";
import { Badge } from "@/components/ui/badge";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Button } from "@/components/ui/button";
import { useLocale } from "@/components/providers/LocaleProvider";

function formatDeadline(d?: string) {
  if (!d) return "";
  const date = new Date(d);
  return date.toLocaleDateString(undefined, {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export function NotificationBell() {
  const { t } = useLocale();
  const router = useRouter();
  const [pendingSteps, setPendingSteps] = useState<ApprovalStep[]>([]);
  const [nearDeadline, setNearDeadline] = useState<RequestResponse[]>([]);
  const [open, setOpen] = useState(false);
  const pollRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const fetchData = useCallback(async () => {
    try {
      const [steps, requests] = await Promise.all([
        getPendingSteps(),
        getNearDeadlineRequests(3),
      ]);
      setPendingSteps(steps);
      setNearDeadline(requests);
    } catch {
      setPendingSteps([]);
      setNearDeadline([]);
    }
  }, []);

  useEffect(() => {
    const run = () => {
      void fetchData();
    };
    queueMicrotask(run);
    pollRef.current = setInterval(run, 60_000);
    return () => {
      if (pollRef.current) clearInterval(pollRef.current);
    };
  }, [fetchData]);

  const totalCount = pendingSteps.length + nearDeadline.length;

  return (
    <DropdownMenu open={open} onOpenChange={setOpen}>
      <DropdownMenuTrigger asChild>
        <Button variant="ghost" size="icon" className="relative h-9 w-9">
          <span className="text-lg" aria-hidden>🔔</span>
          {totalCount > 0 && (
            <Badge
              className="absolute -right-1 -top-1 h-5 min-w-5 px-1 text-[10px]"
              variant="destructive"
            >
              {totalCount > 99 ? "99+" : totalCount}
            </Badge>
          )}
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-80">
        <div className="px-2 py-1.5 text-xs font-semibold text-muted-foreground">
          {t("notifications.title") || "Thông báo"}
        </div>
        {pendingSteps.length > 0 && (
          <>
            <div className="px-2 py-1 text-[11px] font-medium text-muted-foreground">
              {t("notifications.pending") || "Chờ duyệt"}
            </div>
            {pendingSteps.slice(0, 5).map((s) => (
              <DropdownMenuItem
                key={s.id}
                onClick={() => {
                  setOpen(false);
                  router.push(`/requests/${s.requestId}`);
                }}
              >
                <span className="truncate">{s.requestTitle || s.id}</span>
              </DropdownMenuItem>
            ))}
          </>
        )}
        {nearDeadline.length > 0 && (
          <>
            <div className="px-2 py-1 text-[11px] font-medium text-amber-600 dark:text-amber-400">
              {t("notifications.nearDeadline") || "Gần deadline"}
            </div>
            {nearDeadline.slice(0, 5).map((r) => (
              <DropdownMenuItem
                key={r.id}
                onClick={() => {
                  setOpen(false);
                  router.push(`/requests/${r.id}`);
                }}
              >
                <div className="flex flex-col gap-0.5">
                  <span className="truncate font-medium">{r.title}</span>
                  <span className="text-[10px] text-muted-foreground">
                    {formatDeadline(r.deadline)}
                  </span>
                </div>
              </DropdownMenuItem>
            ))}
          </>
        )}
        {totalCount === 0 && (
          <div className="px-3 py-4 text-center text-sm text-muted-foreground">
            {t("notifications.empty") || "Không có thông báo mới"}
          </div>
        )}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
