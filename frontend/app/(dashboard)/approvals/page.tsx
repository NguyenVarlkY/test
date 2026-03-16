"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useAuth } from "@/components/providers/AuthProvider";
import { useLocale } from "@/components/providers/LocaleProvider";
import { useRouter } from "next/navigation";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { toast } from "@/hooks/use-toast";
import { actOnStep, bulkApproveSteps, getPendingSteps, type ApprovalStep } from "@/lib/api/requests";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { useRealtime } from "@/hooks/useRealtime";
import { getStepStatusClassName } from "@/lib/statusStyles";

export default function ApprovalsPage() {
  const { user } = useAuth();
  const { t } = useLocale();
  const router = useRouter();
  const searchRef = useRef<HTMLInputElement>(null);
  const [steps, setSteps] = useState<ApprovalStep[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(0);
  const [pageSize] = useState(10);
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [bulkLoading, setBulkLoading] = useState(false);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [bulkApproveComment, setBulkApproveComment] = useState("");
  const [rejectDialogOpen, setRejectDialogOpen] = useState(false);
  const [bulkRejectComment, setBulkRejectComment] = useState("");
  // Single approve/reject modal (note)
  const [singleActionModal, setSingleActionModal] = useState<{ step: ApprovalStep; action: "APPROVE" | "REJECT" } | null>(null);
  const [singleActionNote, setSingleActionNote] = useState("");
  const [singleActionSubmitting, setSingleActionSubmitting] = useState(false);
  // Per-step approve/reject loading
  const [actionLoading, setActionLoading] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await getPendingSteps();
      setSteps(Array.isArray(data) ? data : []);
    } catch (err) {
      const anyErr = err as { response?: { data?: { message?: string } }; message?: string };
      setError(anyErr?.response?.data?.message ?? anyErr?.message ?? "Cannot load pending approvals list");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  useRealtime({ enabled: false, onMessage: () => { load(); } });

  const toggleSelection = (id: string) => {
    setSelected((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id); else next.add(id);
      return next;
    });
  };

  const handleBulkApprove = async () => {
    if (selected.size === 0) return;
    setBulkLoading(true);
    const comment = bulkApproveComment.trim() || undefined;
    try {
      const ids = Array.from(selected);
      if (comment) {
        for (const stepId of ids) {
          const step = steps.find((s) => s.id === stepId);
          if (step?.requestId) await actOnStep({ requestId: step.requestId, stepId, action: "APPROVE", comment });
        }
      } else {
        await bulkApproveSteps(ids);
      }
      setSelected(new Set());
      setDialogOpen(false);
      setBulkApproveComment("");
      await load();
      toast({ title: t("approvals.approveSuccess") || "Approved successfully" });
    } catch (err: unknown) {
      const e = err as { normalizedMessage?: string; response?: { data?: { message?: string } }; message?: string };
      toast({
        title: t("approvals.approveFailed") || "Approve failed",
        description: e?.normalizedMessage ?? e?.response?.data?.message ?? (err as Error)?.message,
        variant: "destructive",
      });
    } finally {
      setBulkLoading(false);
    }
  };

  const handleBulkReject = async () => {
    if (selected.size === 0) return;
    setBulkLoading(true);
    try {
      const comment = bulkRejectComment.trim() || undefined;
      for (const stepId of selected) {
        const step = steps.find((s) => s.id === stepId);
        if (step?.requestId) {
          await actOnStep({ requestId: step.requestId, stepId, action: "REJECT", comment });
        }
      }
      setSelected(new Set());
      setRejectDialogOpen(false);
      setBulkRejectComment("");
      await load();
      toast({ title: t("approvals.rejectSuccess") || "Rejected successfully" });
    } catch (err: unknown) {
      const e = err as { normalizedMessage?: string; response?: { data?: { message?: string } }; message?: string };
      toast({
        title: t("approvals.rejectFailed") || "Reject failed",
        description: e?.normalizedMessage ?? e?.response?.data?.message ?? (err as Error)?.message,
        variant: "destructive",
      });
    } finally {
      setBulkLoading(false);
    }
  };

  const openSingleActionModal = (step: ApprovalStep, action: "APPROVE" | "REJECT") => {
    setSingleActionModal({ step, action });
    setSingleActionNote("");
  };

  const handleSingleActionConfirm = async () => {
    if (!singleActionModal) return;
    const { step, action } = singleActionModal;
    setSingleActionSubmitting(true);
    try {
      const comment = singleActionNote.trim() || undefined;
      await actOnStep({ requestId: step.requestId ?? "", stepId: step.id, action, comment });
      setSingleActionModal(null);
      setSingleActionNote("");
      toast({ title: action === "APPROVE" ? (t("approvals.approved") || "Đã duyệt") : (t("approvals.rejected") || "Đã từ chối") });
      await load();
    } catch (err: unknown) {
      const e = err as { normalizedMessage?: string; response?: { data?: { message?: string } }; message?: string };
      toast({
        title: t("approvals.actionFailed") || "Thao tác thất bại",
        description: e?.normalizedMessage ?? e?.response?.data?.message ?? (err as Error)?.message,
        variant: "destructive",
      });
    } finally {
      setSingleActionSubmitting(false);
    }
  };

  const filtered = useMemo(() => {
    const keyword = search.trim().toLowerCase();
    if (!keyword) return steps;
    return steps.filter(
      (s) =>
        s.approverName?.toLowerCase().includes(keyword) ||
        s.approverEmail?.toLowerCase().includes(keyword) ||
        s.requestTitle?.toLowerCase().includes(keyword),
    );
  }, [steps, search]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize));
  const currentPage = Math.min(page, totalPages - 1);
  const start = currentPage * pageSize;
  const currentItems = filtered.slice(start, start + pageSize);

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div>
          <h2 className="text-xl font-semibold">{t("approvals.title")}</h2>
          <p className="text-sm text-muted-foreground">{t("approvals.subtitle")}</p>
        </div>
        <div className="flex gap-2">
          <Input
            ref={searchRef}
            placeholder={t("approvals.searchPlaceholder")}
            className="w-64"
            defaultValue=""
            onKeyDown={(e) => {
              if (e.key === "Enter") {
                setSearch(searchRef.current?.value?.trim() ?? "");
                setPage(0);
              }
            }}
          />
          <Button variant="outline" size="sm" onClick={() => { setSearch(searchRef.current?.value?.trim() ?? ""); setPage(0); }}>
            {t("common.search")}
          </Button>
          <Button variant="outline" size="sm" onClick={load} disabled={loading}>
            {t("common.refresh")}
          </Button>
        </div>
      </div>

      {error && <p className="text-sm text-amber-600 dark:text-amber-400">{error}</p>}

      <div className="rounded-md border bg-card">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead className="w-12 text-center">{t("common.stt") || "STT"}</TableHead>
              <TableHead className="w-8"></TableHead>
              <TableHead>{t("approvals.step")}</TableHead>
              <TableHead>{t("requests.titleCol")}</TableHead>
              <TableHead>{t("approvals.approver")}</TableHead>
              <TableHead>{t("requests.status")}</TableHead>
              <TableHead className="w-[180px]">{t("common.action") || "Hành động"}</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {loading ? (
              <TableRow>
                <TableCell colSpan={7} className="py-8 text-center text-muted-foreground">
                  {t("common.loading")}
                </TableCell>
              </TableRow>
            ) : currentItems.length === 0 ? (
              <TableRow>
                <TableCell colSpan={7} className="py-8 text-center">
                  <p className="text-muted-foreground">{t("approvals.noPending")}</p>
                  <p className="mt-2 text-xs text-muted-foreground max-w-md mx-auto">
                    {t("approvals.noPendingHint")}
                  </p>
                </TableCell>
              </TableRow>
            ) : (
              currentItems.map((step, index) => (
                <TableRow
                  key={step.id}
                  className="cursor-pointer hover:bg-muted/50"
                  onClick={() => step.requestId && router.push(`/requests/${step.requestId}`)}
                >
                  <TableCell className="w-12 text-center text-muted-foreground" onClick={(e) => e.stopPropagation()}>
                    {start + index + 1}
                  </TableCell>
                  <TableCell onClick={(e) => e.stopPropagation()}>
                    <input
                      type="checkbox"
                      className="h-4 w-4 accent-primary"
                      checked={selected.has(step.id)}
                      onChange={() => toggleSelection(step.id)}
                    />
                  </TableCell>
                  <TableCell className="text-xs text-muted-foreground">#{step.stepOrder}</TableCell>
                  <TableCell className="font-medium">
                    {step.requestTitle ?? "-"}
                  </TableCell>
                  <TableCell>
                    <div className="flex flex-col gap-1">
                      {step.approverEmail !== user?.email && (
                        <Badge variant="secondary" className="w-fit text-xs">
                          {t("approvals.onBehalfOf") || "On behalf of"} {step.approverName ?? step.approverEmail}
                        </Badge>
                      )}
                      <span className="text-sm">{step.approverName}</span>
                      <span className="text-xs text-muted-foreground">{step.approverEmail}</span>
                    </div>
                  </TableCell>
                  <TableCell>
                    <Badge variant="outline" className={getStepStatusClassName("PENDING")}>
                      {t("status.PENDING") || "Đang chờ duyệt"}
                    </Badge>
                  </TableCell>
                  <TableCell onClick={(e) => e.stopPropagation()}>
                    <div className="flex gap-1">
                      <Button
                        size="sm"
                        disabled={actionLoading === step.id}
                        onClick={() => openSingleActionModal(step, "APPROVE")}
                      >
                        {t("approvals.approve") || "Duyệt"}
                      </Button>
                      <Button
                        size="sm"
                        variant="destructive"
                        disabled={actionLoading === step.id}
                        onClick={() => openSingleActionModal(step, "REJECT")}
                      >
                        {t("approvals.reject") || "Từ chối"}
                      </Button>
                    </div>
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </div>

      <div className="flex items-center justify-between text-sm text-muted-foreground">
        <div className="flex items-center gap-3">
          <span>
            {t("common.total")} {filtered.length} • {t("common.page")} {currentPage + 1}/{totalPages}
          </span>
          {selected.size > 0 && (
            <span className="text-xs text-primary font-medium">
              {t("common.selected")} {selected.size}
            </span>
          )}
          <Button
            size="sm"
            disabled={selected.size === 0 || bulkLoading}
            onClick={() => setDialogOpen(true)}
          >
            {t("approvals.approveSelected") || "Duyệt đã chọn"} {selected.size > 0 && `(${selected.size})`}
          </Button>
          <Button
            size="sm"
            variant="destructive"
            disabled={selected.size === 0 || bulkLoading}
            onClick={() => setRejectDialogOpen(true)}
          >
            {t("approvals.rejectSelected") || "Từ chối đã chọn"} {selected.size > 0 && `(${selected.size})`}
          </Button>
        </div>
        <div className="flex gap-2">
          <Button size="sm" variant="outline" disabled={currentPage === 0} onClick={() => setPage((p) => Math.max(0, p - 1))}>
            {t("common.previous")}
          </Button>
          <Button size="sm" variant="outline" disabled={currentPage + 1 >= totalPages} onClick={() => setPage((p) => p + 1 < totalPages ? p + 1 : p)}>
            {t("common.next")}
          </Button>
        </div>
      </div>

      <Dialog open={dialogOpen} onOpenChange={(open) => { if (!open) setBulkApproveComment(""); setDialogOpen(open); }}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{t("approvals.confirmApprove")}</DialogTitle>
            <DialogDescription className="text-sm text-muted-foreground">
              {t("approvals.confirmApproveDesc", { count: selected.size })}
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-2">
            <Label className="text-sm">{t("requestDetail.commentOptional")}</Label>
            <Textarea
              placeholder={t("requestDetail.commentPlaceholder")}
              value={bulkApproveComment}
              onChange={(e) => setBulkApproveComment(e.target.value)}
              className="min-h-[80px]"
            />
          </div>
          <DialogFooter>
            <Button size="sm" variant="outline" disabled={bulkLoading} onClick={() => { setDialogOpen(false); setBulkApproveComment(""); }}>
              {t("common.cancel") || "Hủy"}
            </Button>
            <Button size="sm" disabled={bulkLoading} onClick={handleBulkApprove}>
              {bulkLoading ? t("approvals.approving") : t("common.confirm")}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={rejectDialogOpen} onOpenChange={setRejectDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{t("approvals.confirmReject")}</DialogTitle>
            <DialogDescription className="text-sm text-muted-foreground">
              {t("approvals.confirmRejectDesc", { count: selected.size })}
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-2">
            <Label className="text-sm">{t("approvals.rejectReasonLabel")}</Label>
            <Textarea
              placeholder={t("approvals.rejectReasonPlaceholder")}
              value={bulkRejectComment}
              onChange={(e) => setBulkRejectComment(e.target.value)}
              className="min-h-[80px]"
            />
          </div>
          <DialogFooter>
            <Button size="sm" variant="outline" disabled={bulkLoading} onClick={() => { setRejectDialogOpen(false); setBulkRejectComment(""); }}>
              {t("common.cancel") || "Hủy"}
            </Button>
            <Button size="sm" variant="destructive" disabled={bulkLoading} onClick={handleBulkReject}>
              {bulkLoading ? t("approvals.rejecting") || "Đang xử lý..." : t("approvals.rejectSelected") || "Từ chối đã chọn"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={!!singleActionModal} onOpenChange={(open) => { if (!open) { setSingleActionModal(null); setSingleActionNote(""); } }}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>
              {singleActionModal?.action === "APPROVE" ? (t("approvals.confirmApproveOne") ?? "Duyệt") : (t("approvals.confirmRejectOne") ?? "Từ chối")}
            </DialogTitle>
            <DialogDescription className="text-sm text-muted-foreground">
              {singleActionModal?.step.requestTitle ? `"${singleActionModal.step.requestTitle}"` : ""} · {t("requestDetail.commentOptional")}
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-2">
            <Label className="text-sm">{t("requestDetail.commentOptional")}</Label>
            <Textarea
              placeholder={t("requestDetail.commentPlaceholder")}
              value={singleActionNote}
              onChange={(e) => setSingleActionNote(e.target.value)}
              className="min-h-[80px]"
            />
          </div>
          <DialogFooter>
            <Button size="sm" variant="outline" disabled={singleActionSubmitting} onClick={() => { setSingleActionModal(null); setSingleActionNote(""); }}>
              {t("common.cancel") || "Hủy"}
            </Button>
            <Button
              size="sm"
              variant={singleActionModal?.action === "REJECT" ? "destructive" : "default"}
              disabled={singleActionSubmitting}
              onClick={handleSingleActionConfirm}
            >
              {singleActionSubmitting ? (t("common.saving") || "Đang gửi...") : (singleActionModal?.action === "APPROVE" ? (t("approvals.approve") || "Duyệt") : (t("approvals.reject") || "Từ chối"))}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
