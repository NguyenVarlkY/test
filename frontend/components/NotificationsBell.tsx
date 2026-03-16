"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { useLocale } from "@/components/providers/LocaleProvider";
import { useAuth } from "@/components/providers/AuthProvider";
import { getPendingSteps, getMyPendingCount } from "@/lib/api/requests";

type AlertsState = {
  myPendingCount: number | null;
  pendingApprovalsCount: number | null;
};

// compact prop reserved for future compact UI variant
export function NotificationsBell(_props: { compact?: boolean }) {
  void _props;
  const { t } = useLocale();
  const router = useRouter();
  const { user } = useAuth();
  const [open, setOpen] = useState(false);
  const [state, setState] = useState<AlertsState>({
    myPendingCount: null,
    pendingApprovalsCount: null,
  });
  const [loading, setLoading] = useState(false);

  const pollRef = useRef<number | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const [pendingSteps, myPendingCount] = await Promise.all([
        getPendingSteps().catch(() => null),
        getMyPendingCount().catch(() => null),
      ]);

      setState({
        pendingApprovalsCount: pendingSteps ? pendingSteps.length : null,
        myPendingCount: myPendingCount ?? null,
      });
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
    if (pollRef.current) window.clearInterval(pollRef.current);
    pollRef.current = window.setInterval(load, 60_000);
    return () => {
      if (pollRef.current) window.clearInterval(pollRef.current);
      pollRef.current = null;
    };
  }, [load]);

  const isApproverLike = user?.role === "ADMIN" || user?.role === "APPROVER";

  const badgeCount = useMemo(() => {
    const a = isApproverLike ? (state.pendingApprovalsCount ?? 0) : 0;
    const b = state.myPendingCount ?? 0;
    return a + b;
  }, [isApproverLike, state.pendingApprovalsCount, state.myPendingCount]);

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button
          variant="outline"
          size="icon"
          className="h-8 w-8 shrink-0 relative"
          onClick={() => load()}
          aria-label={t("alerts.title") || "Notifications"}
        >
          <span className="text-base">🔔</span>
          {badgeCount > 0 && (
            <span className="absolute -right-0.5 -top-0.5 pointer-events-none">
              <Badge className="h-4 min-w-4 justify-center px-1 py-0 text-[10px] leading-4">
                {badgeCount > 99 ? "99+" : badgeCount}
              </Badge>
            </span>
          )}
        </Button>
      </DialogTrigger>

      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>{t("alerts.title") || "Notifications"}</DialogTitle>
          <DialogDescription className="text-xs text-muted-foreground">
            {t("alerts.desc") || "Pending items and near-deadline reminders."}
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-3">
          {isApproverLike && (
            <div className="rounded-md border p-3">
              <div className="flex items-center justify-between gap-3">
                <p className="text-sm font-medium">{t("alerts.pendingApprovals") || "Pending approvals"}</p>
                <Badge className="px-2 py-0 text-[11px] leading-5">
                  {state.pendingApprovalsCount ?? "—"}
                </Badge>
              </div>
              <div className="mt-2 flex justify-end">
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={() => {
                    setOpen(false);
                    router.push("/approvals");
                  }}
                >
                  {t("alerts.openApprovals") || "Open"}
                </Button>
              </div>
            </div>
          )}

          <div className="rounded-md border p-3">
            <div className="flex items-center justify-between gap-3">
              <p className="text-sm font-medium">{t("alerts.myPendingRequests") || "My pending requests"}</p>
              <Badge className="px-2 py-0 text-[11px] leading-5">
                {state.myPendingCount ?? "—"}
              </Badge>
            </div>
            <div className="mt-2 flex justify-end">
              <Button
                variant="secondary"
                size="sm"
                onClick={() => {
                  setOpen(false);
                  router.push("/requests?mode=mine&status=PENDING");
                }}
              >
                {t("alerts.openRequests") || "Open"}
              </Button>
            </div>
          </div>

          {/* Near-deadline block removed for requester UX simplification */}
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={() => load()} disabled={loading}>
            {loading ? (t("common.loading") || "Loading...") : (t("common.refresh") || "Refresh")}
          </Button>
          <Button onClick={() => setOpen(false)}>{t("common.close") || "Close"}</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

