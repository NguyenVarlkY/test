"use client";

import React, { useRef, useState } from "react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import type {
  ApprovalStep,
  AuditLogItem,
  RequestResponse,
} from "@/lib/api/requests";
import type { UserSuggestion } from "@/lib/api/users";
import {
  getRequestStatusClassName,
  getRequestTypeClassName,
  getStepStatusClassName,
  getStepStepperClassName,
} from "@/lib/statusStyles";

type TFunc = (key: string, params?: Record<string, string | number>) => string;

interface Props {
  t: TFunc;
  request: RequestResponse;
  steps: ApprovalStep[];
  auditLogs?: AuditLogItem[];
  assignApproverEmailRef: React.RefObject<HTMLInputElement | null>;
  assignNoteRef: React.RefObject<HTMLInputElement | null>;
  onAssign: () => void;
  onSubmit: () => void;
  onApproveStep: (stepId: string, comment?: string) => void;
  onRejectStep: (stepId: string, comment?: string) => void;
  loading: boolean;
  suggestions: UserSuggestion[];
  currentUserEmail?: string;
  departmentLabel?: string;
  canAddStep?: boolean;
  isCreator?: boolean;
  canSubmit?: boolean;
  canEdit?: boolean;
  canDelete?: boolean;
  actionButtonsDisabled?: boolean;
  onEdit?: () => void;
  onDelete?: () => void;
}

function stepStatusLabel(status: ApprovalStep["status"]): string {
  switch (status) {
    case "PENDING":  return "Đang chờ duyệt";
    case "WAITING":  return "Chưa đến lượt";
    case "APPROVED": return "Đã duyệt";
    case "REJECTED": return "Từ chối";
    case "SKIPPED":  return "Bỏ qua";
    default:         return String(status);
  }
}

export const RequestDetailView = React.memo(function RequestDetailView(props: Props) {
  const {
    request,
    steps,
    onSubmit,
    onApproveStep,
    onRejectStep,
    loading,
    auditLogs = [],
    currentUserEmail,
    departmentLabel,
    isCreator = false,
    canSubmit = false,
    canEdit = false,
    canDelete = false,
    canAddStep = false,
    actionButtonsDisabled = false,
    onEdit,
    onDelete,
    onAssign,
    assignApproverEmailRef,
    assignNoteRef,
    suggestions = [],
    t,
  } = props;
  const stepCommentRefs = useRef<Record<string, HTMLTextAreaElement | null>>({});
  const [showAllLogs, setShowAllLogs] = useState(false);
  const AUDIT_LOG_PREVIEW = 5;

  return (
    <div className="space-y-6">
      {/* Workflow visualization stepper */}
      <Card className="overflow-hidden">
        <CardHeader className="pb-2">
          <CardTitle className="text-sm font-medium text-muted-foreground">
            {t("requestDetail.workflow")}
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex flex-wrap items-center gap-2">
            <div className="flex items-center gap-2 rounded-full bg-muted px-3 py-1.5 text-sm">
              <span className="font-medium">{request.createdByName}</span>
              <span className="text-muted-foreground">({t("requestDetail.requester")})</span>
            </div>
            {steps.map((step) => (
              <div key={step.id} className="flex items-center gap-2">
                <span className="text-muted-foreground">→</span>
                <div
                  className={`flex items-center gap-2 rounded-full px-3 py-1.5 text-sm ${getStepStepperClassName(step.status)}`}
                >
                  <span className="font-medium">{t("requestDetail.step")} {step.stepOrder}</span>
                  <span>{step.approverName}</span>
                  <Badge variant="outline" className={getStepStatusClassName(step.status) + " text-xs"}>
                    {stepStatusLabel(step.status)}
                  </Badge>
                </div>
              </div>
            ))}
            {request.status === "APPROVED" && (
              <>
                <span className="text-muted-foreground">→</span>
                <div className="rounded-full bg-emerald-500/20 px-3 py-1.5 text-sm font-medium text-emerald-700 dark:text-emerald-400">
                  {t("requestDetail.done")}
                </div>
              </>
            )}
            {request.status === "REJECTED" && (
              <>
                <span className="text-muted-foreground">→</span>
                <div className="rounded-full bg-rose-500/20 px-3 py-1.5 text-sm font-medium text-rose-700 dark:text-rose-400">
                  {t("requestDetail.rejected")}
                </div>
              </>
            )}
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="flex flex-row items-center justify-between gap-4">
          <div>
            <CardTitle className="text-xl">
              {request.title}
            </CardTitle>
            <p className="text-sm text-muted-foreground">
              {request.description || t("requestDetail.noDescription")}
            </p>
          </div>
          <div className="flex flex-col items-end gap-2">
            <Badge variant="outline" className={getRequestStatusClassName(request.status)}>
              {t(`status.${request.status}`) || request.status}
            </Badge>
            <Badge variant="outline" className={getRequestTypeClassName(request.requestType || "")}>
              {t(`requestType.${request.requestType}`) || request.requestType || "—"}
            </Badge>
            <div className="flex flex-wrap items-center gap-2 mt-1">
              {canSubmit && (
                <Button
                  size="sm"
                  disabled={loading || actionButtonsDisabled}
                  onClick={onSubmit}
                >
                  {t("requestDetail.submit")}
                </Button>
              )}
              {canEdit && onEdit && (
                <Button
                  size="sm"
                  variant="outline"
                  disabled={loading || actionButtonsDisabled}
                  onClick={onEdit}
                >
                  {t("requestDetail.edit") || "Chỉnh sửa"}
                </Button>
              )}
              {canDelete && onDelete && (
                <Button
                  size="sm"
                  variant="destructive"
                  disabled={loading || actionButtonsDisabled}
                  onClick={onDelete}
                >
                  {t("requestDetail.delete") || "Xóa"}
                </Button>
              )}
            </div>
            {request.requestType?.toUpperCase() === "LEAVE" && (request.fromDate || request.toDate) && (
              <span className="text-xs text-muted-foreground">
                {request.fromDate && new Date(request.fromDate).toLocaleDateString()}
                {request.fromDate && request.toDate && " → "}
                {request.toDate && new Date(request.toDate).toLocaleDateString()}
                {request.leaveType && ` (${t(`leaveType.${request.leaveType}`)})`}
              </span>
            )}
          </div>
        </CardHeader>
        <CardContent className="grid gap-4 text-sm md:grid-cols-2">
          <div>
            <h3 className="mb-1 text-xs font-semibold uppercase text-muted-foreground">
              {t("requestDetail.createdBy")}
            </h3>
            <p>{request.createdByName}</p>
            <p className="text-muted-foreground">
              {request.createdByEmail}
            </p>
          </div>
          <div>
            <h3 className="mb-1 text-xs font-semibold uppercase text-muted-foreground">
              {t("requestDetail.department") || "Phòng ban"}
            </h3>
            <p>{departmentLabel || request.department || "—"}</p>
          </div>
          <div>
            <h3 className="mb-1 text-xs font-semibold uppercase text-muted-foreground">
              {t("requestDetail.time")}
            </h3>
            <p>
              {t("requestDetail.createdAt")}:{" "}
              {new Date(request.createdAt).toLocaleString()}
            </p>
            <p>
              {t("requestDetail.updatedAt")}:{" "}
              {new Date(request.updatedAt).toLocaleString()}
            </p>
          </div>
        </CardContent>
      </Card>

      <div className="grid gap-6 md:grid-cols-[2fr,1.5fr]">
        <Card>
          <CardContent className="space-y-3 pt-6">
            {steps.length === 0 && (
              <p className="text-sm text-muted-foreground">{t("requestDetail.noStepsYet") || "Chưa có bước duyệt nào."}</p>
            )}
            {steps.length > 0 && (
              <ul className="space-y-2">
                {steps.map((step) => (
                  <li
                    key={step.id}
                    className="rounded-md border px-3 py-2 space-y-2"
                  >
                    <div className="flex items-center justify-between">
                      <div>
                        <p className="text-sm font-medium">
                          {t("requestDetail.step")} {step.stepOrder} - {step.approverName}
                        </p>
                        <p className="text-xs text-muted-foreground">
                          {step.approverEmail}
                        </p>
                        {step.note && (
                          <p className="text-xs text-muted-foreground mt-1 italic">
                            Note: {step.note}
                          </p>
                        )}
                        {(step.status === "APPROVED" || step.status === "REJECTED") && step.actionComment && (
                          <p className="text-xs mt-1 text-muted-foreground border-l-2 border-muted pl-2">
                            {step.status === "APPROVED" ? (t("requestDetail.approvedComment") || "Ghi chú khi duyệt: ") : (t("requestDetail.rejectedComment") || "Lý do từ chối: ")}
                            {step.actionComment}
                          </p>
                        )}
                      </div>
                      <Badge variant="outline" className={getStepStatusClassName(step.status)}>
                        {stepStatusLabel(step.status)}
                      </Badge>
                    </div>
                    {step.status === "PENDING" &&
                      currentUserEmail &&
                      step.approverEmail?.toLowerCase() === currentUserEmail.toLowerCase() && (
                      <div className="flex flex-col gap-2 pt-1 border-t">
                        <Label className="text-xs">{t("requestDetail.commentOptional")}</Label>
                        <Textarea
                          ref={(el) => { stepCommentRefs.current[step.id] = el; }}
                          placeholder={t("requestDetail.commentPlaceholder")}
                          className="min-h-[60px]"
                          defaultValue=""
                        />
                        <div className="flex gap-1">
                          <Button
                            size="sm"
                            variant="outline"
                            disabled={loading}
                            onClick={() => {
                              const comment = stepCommentRefs.current[step.id]?.value?.trim();
                              onApproveStep(step.id, comment || undefined);
                              if (stepCommentRefs.current[step.id]) stepCommentRefs.current[step.id]!.value = "";
                            }}
                          >
                            {t("requestDetail.approveStep")}
                          </Button>
                          <Button
                            size="sm"
                            variant="destructive"
                            disabled={loading}
                            onClick={() => {
                              const comment = stepCommentRefs.current[step.id]?.value?.trim();
                              onRejectStep(step.id, comment || undefined);
                              if (stepCommentRefs.current[step.id]) stepCommentRefs.current[step.id]!.value = "";
                            }}
                          >
                            {t("requestDetail.rejectStep")}
                          </Button>
                        </div>
                      </div>
                    )}
                  </li>
                ))}
              </ul>
            )}
          </CardContent>
        </Card>

        {canAddStep && (
          <Card>
            <CardHeader>
              <CardTitle className="text-sm font-medium">{t("requestDetail.addApprovalStep") || "Thêm bước duyệt"}</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              <div className="space-y-1">
                <Label className="text-xs">{t("requestDetail.assignApproversTitle") || "Email người duyệt"}</Label>
                <Input
                  ref={assignApproverEmailRef}
                  list="approver-suggestions"
                  placeholder={t("requestDetail.suggestPlaceholder") || "email@example.com"}
                />
                <datalist id="approver-suggestions">
                  {suggestions.map((s) => (
                    <option key={s.email} value={s.email}>{s.fullName} ({s.email})</option>
                  ))}
                </datalist>
              </div>
              <div className="space-y-1">
                <Label className="text-xs">{t("requestDetail.stepNote")}</Label>
                <Input ref={assignNoteRef} placeholder={t("requestDetail.stepNotePlaceholder") || "Ghi chú cho bước này"} />
              </div>
              <Button size="sm" className="w-full" onClick={onAssign} disabled={loading}>
                {t("requestDetail.addApprovalStep") || "Thêm bước"}
              </Button>
            </CardContent>
          </Card>
        )}
      </div>

      {auditLogs.length > 0 && (
        <Card>
          <CardHeader className="flex flex-row items-start justify-between gap-2">
            <div>
              <CardTitle>{t("requestDetail.auditLog")}</CardTitle>
              <p className="text-xs text-muted-foreground">{t("requestDetail.auditLogDesc")}</p>
            </div>
            <span className="text-xs text-muted-foreground shrink-0 pt-1">{auditLogs.length} {t("common.records") || "bản ghi"}</span>
          </CardHeader>
          <CardContent>
            <ul className="space-y-2">
              {(showAllLogs ? auditLogs : auditLogs.slice(0, AUDIT_LOG_PREVIEW)).map((log) => (
                <li key={log.id} className="rounded border px-3 py-2 text-sm">
                  <div className="flex flex-wrap items-start gap-2">
                    <span className="shrink-0 font-medium text-muted-foreground">
                      {new Date(log.createdAt).toLocaleString()}
                    </span>
                    <span className="shrink-0 font-mono text-xs">{log.actionType}</span>
                    <span className="text-muted-foreground">{log.actorEmail}</span>
                    {log.details && (
                      <span className="truncate text-muted-foreground">— {log.details}</span>
                    )}
                  </div>
                  {(log.ipAddress || log.userAgent) && (
                    <div className="mt-1 flex flex-wrap gap-x-3 gap-y-0.5 text-xs text-muted-foreground">
                      {log.ipAddress && <span>IP: {log.ipAddress}</span>}
                      {log.userAgent && <span className="break-all">UA: {log.userAgent}</span>}
                    </div>
                  )}
                </li>
              ))}
            </ul>
            {auditLogs.length > AUDIT_LOG_PREVIEW && (
              <Button
                variant="ghost"
                size="sm"
                className="mt-3 w-full text-xs"
                onClick={() => setShowAllLogs((v) => !v)}
              >
                {showAllLogs
                  ? (t("common.showLess") || "Thu gọn")
                  : (t("common.showMore") || `Xem thêm (${auditLogs.length - AUDIT_LOG_PREVIEW})`)}
              </Button>
            )}
          </CardContent>
        </Card>
      )}

      <Card>
        <CardHeader>
          <CardTitle>{t("requestDetail.summary")}</CardTitle>
        </CardHeader>
        <CardContent>
          <Textarea
            readOnly
            className="min-h-[120px]"
            value={[
              `Current status: ${request.status}`,
              `Total approval steps: ${steps.length}`,
            ].join("\n")}
          />
        </CardContent>
      </Card>
    </div>
  );
});

