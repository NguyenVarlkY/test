"use client";

import { useEffect, useRef, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { useAuth } from "@/components/providers/AuthProvider";
import { useLocale } from "@/components/providers/LocaleProvider";
import {
  actOnStep,
  addStep,
  getRequestAuditLogs,
  getRequestById,
  getSteps,
  submitRequest,
  deleteRequest,
  type ApprovalStep,
  type AuditLogItem,
  type RequestResponse,
} from "@/lib/api/requests";
import { getApproverSuggestions, type UserSuggestion } from "@/lib/api/users";
import { getDepartments, type Department } from "@/lib/api/admin";
import { getApiErrorMessage } from "@/lib/api/client";
import { RequestDetailView } from "@/presenters/requests/RequestDetailView";
import { Button } from "@/components/ui/button";
import { ConfirmDialog } from "@/components/ConfirmDialog";
import { toast } from "@/hooks/use-toast";

export function RequestDetailContainer() {
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const { user } = useAuth();
  const { t } = useLocale();
  const id = params?.id;

  const [request, setRequest] = useState<RequestResponse | null>(null);
  const [steps, setSteps] = useState<ApprovalStep[]>([]);
  const [auditLogs, setAuditLogs] = useState<AuditLogItem[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [suggestions, setSuggestions] = useState<UserSuggestion[]>([]);
  const [departments, setDepartmentsState] = useState<Department[]>([]);
  const [assignDepartment, setAssignDepartment] = useState<string>("");

  const assignApproverEmailRef = useRef<HTMLInputElement>(null);
  const assignNoteRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!id) return;
    let cancelled = false;
    const load = async () => {
      setLoading(true);
      setError(null);
      try {
        const req = await getRequestById(String(id));
        if (cancelled) return;
        setRequest(req);
        const [st, logs, depts] = await Promise.all([
          getSteps(String(id)),
          user?.role === "ADMIN" || user?.role === "APPROVER"
            ? getRequestAuditLogs(String(id), 50).catch(() => [])
            : Promise.resolve([] as AuditLogItem[]),
          getDepartments().catch(() => []),
        ]);
        if (cancelled) return;
        setSteps(st);
        setAuditLogs(logs);
        setDepartmentsState(depts);
      } catch (err: unknown) {
        if (cancelled) return;
        const anyErr = err as { response?: { status?: number } } | undefined;
        const status = anyErr?.response?.status as number | undefined;
        if (status === 404) {
          toast({ title: t("requestDetail.notFound") || "Request not found", variant: "destructive" });
          router.push("/requests");
          return;
        }
        setError(getApiErrorMessage(err) ?? t("requests.loadError"));
      } finally {
        if (!cancelled) setLoading(false);
      }
    };
    load();
    return () => { cancelled = true; };
  }, [id, router, t, user?.role]);

  useEffect(() => {
    if (request?.department != null) setAssignDepartment(typeof request.department === "string" ? request.department : (request.department as { name?: string })?.name ?? "");
  }, [request?.department]);

  useEffect(() => {
    if (!id) return;
    const deptCode = assignDepartment?.trim();
    const departmentId = deptCode ? departments.find((d) => d.code === deptCode)?.id : undefined;
    getApproverSuggestions({ departmentId })
      .then(setSuggestions)
      .catch(() => setSuggestions([]));
  }, [id, assignDepartment, departments]);

  const refreshSteps = async () => {
    if (!id) return;
    try {
      const st = await getSteps(String(id));
      setSteps(st);
    } catch {
      // ignore
    }
  };

  const handleAssign = async () => {
    if (!id) return;
    const approverEmail = assignApproverEmailRef.current?.value?.trim() ?? "";
    const nextStepOrder = steps.reduce((max, s) => Math.max(max, Number(s.stepOrder) || 0), 0) + 1;
    const stepOrder = nextStepOrder;
    const note = assignNoteRef.current?.value?.trim();
    if (!approverEmail) {
      toast({ title: t("requestDetail.addStepFailed"), description: t("requestDetail.approverEmailRequired"), variant: "destructive" });
      return;
    }
    setLoading(true);
    try {
      await addStep({
        requestId: String(id),
        approverEmail,
        stepOrder,
        note: note || undefined,
      });
      if (assignApproverEmailRef.current) assignApproverEmailRef.current.value = "";
      if (assignNoteRef.current) assignNoteRef.current.value = "";
      await Promise.all([refreshSteps(), refreshAuditLogs()]);
      toast({
        title: t("requestDetail.stepAdded"),
        description: t("requestDetail.stepAssignedDesc", { email: approverEmail, step: stepOrder }),
      });
    } catch (err: unknown) {
      toast({
        title: t("requestDetail.addStepFailed"),
        description: getApiErrorMessage(err) ?? "Could not add approval step",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  const handleApproveStep = async (stepId: string, comment?: string) => {
    if (!id) return;
    setLoading(true);
    try {
      await actOnStep({
        requestId: String(id),
        stepId,
        action: "APPROVE",
        comment,
      });
      await refreshSteps();
      toast({
        title: t("requestDetail.stepApproved"),
      });
    } catch (err: unknown) {
      toast({
        title: t("requestDetail.approveFailed"),
        description: getApiErrorMessage(err) ?? "Could not approve this step",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  const handleRejectStep = async (stepId: string, comment?: string) => {
    if (!id) return;
    setLoading(true);
    try {
      await actOnStep({
        requestId: String(id),
        stepId,
        action: "REJECT",
        comment,
      });
      await refreshSteps();
      toast({
        title: t("requestDetail.stepRejected"),
      });
    } catch (err: unknown) {
      toast({
        title: t("requestDetail.rejectFailed"),
        description: getApiErrorMessage(err) ?? "Could not reject this step",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };


  const [submitConfirmOpen, setSubmitConfirmOpen] = useState(false);
  const [deleteConfirmOpen, setDeleteConfirmOpen] = useState(false);
  const [deleting, setDeleting] = useState(false);

  const handleSubmit = () => setSubmitConfirmOpen(true);

  const doSubmit = async () => {
    if (!id) return;
    setLoading(true);
    try {
      const updated = await submitRequest(String(id));
      setRequest(updated);
      await refreshAuditLogs();
      setSubmitConfirmOpen(false);
      toast({
        title: t("requestDetail.submitted"),
        description: t("requestDetail.submittedDesc"),
      });
    } catch (err: unknown) {
      toast({
        title: t("requestDetail.submitFailed"),
        description: getApiErrorMessage(err) ?? "Could not submit request",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  if (loading && !request) {
    return (
      <div className="space-y-4">
        <div className="h-10 w-64 animate-pulse rounded bg-muted" />
        <div className="h-40 animate-pulse rounded bg-muted" />
      </div>
    );
  }

  if (error) {
    return (
      <div className="space-y-3">
        <p className="text-sm text-red-500">{error}</p>
        <Button
          size="sm"
          variant="outline"
          onClick={() => window.location.reload()}
        >
          {t("requests.tryAgain")}
        </Button>
      </div>
    );
  }

  const departmentLabel =
    request?.department && departments.length > 0
      ? (() => {
          const code = typeof request.department === "string" ? request.department : "";
          const found = departments.find((d) => d.code === code);
          return found ? found.name : code;
        })()
      : request?.department ?? "";

  if (!request) {
    return null;
  }

  const creatorEmail = (request as { createdByEmail?: string; createdBy?: { email?: string } }).createdByEmail
    ?? (request as { createdBy?: { email?: string } }).createdBy?.email
    ?? "";
  const isCreator = !!user?.email && !!creatorEmail && user.email.toLowerCase() === String(creatorEmail).toLowerCase();
  const canAddStep = user?.role === "ADMIN";
  const hasStepActed = steps.some((s) => s.status === "APPROVED" || s.status === "REJECTED");
  const isApproverWithPendingStep = request.status === "PENDING" && steps.some((s) => s.status === "PENDING" && s.approverEmail === user?.email);
  // Show Submit/Edit/Delete for DRAFT/PENDING so buttons are visible; disable until user is loaded and is creator
  const isAdmin = user?.role === "ADMIN";
  const showSubmit = request.status === "DRAFT" && isCreator;
  const showEdit = (request.status === "DRAFT" || request.status === "PENDING") && !hasStepActed && (isCreator || isAdmin);
  const showDelete = (request.status === "DRAFT" || request.status === "PENDING") && !hasStepActed && (isCreator || isAdmin);
  const actionDisabled = !user || (showSubmit && !isCreator);
  const refreshAuditLogs = async () => {
    if (!id) return;
    if (user?.role !== "ADMIN" && user?.role !== "APPROVER") return;
    try {
      const logs = await getRequestAuditLogs(String(id), 50);
      setAuditLogs(logs);
    } catch {
      // ignore
    }
  };

  return (
    <div className="contents">
      <RequestDetailView
        t={t}
        request={request}
        steps={steps}
        auditLogs={auditLogs}
        assignApproverEmailRef={assignApproverEmailRef}
        assignNoteRef={assignNoteRef}
        onAssign={handleAssign}
        onApproveStep={handleApproveStep}
        onRejectStep={handleRejectStep}
        loading={loading}
        suggestions={suggestions}
        currentUserEmail={user?.email}
        departmentLabel={departmentLabel}
        canAddStep={canAddStep}
        isCreator={isCreator}
        onSubmit={handleSubmit}
        canSubmit={showSubmit}
        canEdit={showEdit}
        canDelete={showDelete}
        actionButtonsDisabled={actionDisabled}
        onEdit={id ? () => router.push(`/requests/${id}/edit`) : undefined}
        onDelete={() => setDeleteConfirmOpen(true)}
      />
      <ConfirmDialog
        open={submitConfirmOpen}
        onOpenChange={setSubmitConfirmOpen}
        title={t("confirm.submitRequest") || "Gửi request duyệt"}
        description={t("confirm.submitRequestDesc") || "Request sẽ chuyển sang trạng thái Chờ duyệt. Bạn có chắc?"}
        cancelLabel={t("common.confirmCancel") || "Hủy"}
        confirmLabel={t("common.submit") || "Gửi"}
        loading={loading}
        onConfirm={doSubmit}
      />
      <ConfirmDialog
        open={deleteConfirmOpen}
        onOpenChange={setDeleteConfirmOpen}
        title={t("confirm.deleteRequest") || "Xóa request"}
        description={t("confirm.deleteRequestDesc") || "Request sẽ bị xóa và không thể khôi phục. Bạn có chắc?"}
        cancelLabel={t("common.confirmCancel") || "Hủy"}
        confirmLabel={t("common.delete") || "Xóa"}
        loading={deleting}
        onConfirm={async () => {
          if (!id) return;
          setDeleting(true);
          try {
            await deleteRequest(String(id));
            toast({ title: t("requestDetail.deleted") || "Đã xóa request" });
            router.push("/requests");
          } catch (err: unknown) {
            toast({ title: t("requestDetail.deleteFailed") || "Xóa thất bại", description: getApiErrorMessage(err) ?? "Could not delete", variant: "destructive" });
          } finally {
            setDeleting(false);
            setDeleteConfirmOpen(false);
          }
        }}
      />
    </div>
  );
}

