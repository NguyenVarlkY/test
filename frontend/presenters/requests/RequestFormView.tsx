import React from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { ConfirmDialog } from "@/components/ConfirmDialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
type TFunc = (key: string) => string;

export type LeaveType = "FULL_DAY" | "HALF_DAY";

interface Values {
  title: string;
  description: string;
  requestType: string;
  deadline: string;
  fromDate: string;
  toDate: string;
  leaveType: LeaveType;
  overtimeStart: string;
  overtimeEnd: string;
  department: string;
  minAmount: string;
  maxAmount: string;
  workflowTemplateId: string;
}

interface DepartmentOption {
  id: string;
  code: string;
  name: string;
}

export interface ApprovalStepDisplay {
  id: string;
  stepOrder: number;
  approverName: string;
  approverEmail: string;
  status: string;
}

interface Props {
  t: TFunc;
  values: Values;
  onChange: (values: Values) => void;
  onSubmit: () => void;
  loading: boolean;
  /** Departments for workflow match (approvers from workflow by department + requestType) */
  departments?: DepartmentOption[];
  /** Request types from approved workflows (dropdown); if empty, shows text input */
  requestTypes?: string[];
  /** When requestType=OTHER and department set, list of workflows to choose from */
  otherWorkflows?: { id: string; name: string }[];
  /** Override card title (e.g. for edit mode) */
  formTitle?: string;
  /** Override submit button label (e.g. "Lưu" for edit) */
  submitLabel?: string;
  /** Approval steps to show on edit (who will approve) */
  approvalSteps?: ApprovalStepDisplay[];
}

export function RequestFormView({
  t,
  values,
  onChange,
  onSubmit,
  loading,
  departments = [],
  requestTypes = [],
  otherWorkflows = [],
  formTitle,
  submitLabel,
  approvalSteps,
}: Props) {
  const [confirmOpen, setConfirmOpen] = React.useState(false);
  const isExpenseType = React.useMemo(() => {
    const rt = (values.requestType ?? "").trim();
    if (!rt) return false;
    const u = rt.toUpperCase();
    const l = rt.toLowerCase();
    return u === "EXPENSE" || u.includes("EXPENSE") || l.includes("chi phí");
  }, [values.requestType]);

  return (
    <>
    {approvalSteps != null && approvalSteps.length > 0 && (
      <Card className="mb-4">
        <CardHeader>
          <CardTitle>{t("requestDetail.workflow") ?? "Quy trình"}</CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-sm text-muted-foreground mb-2">
            {approvalSteps.length} {t("requestDetail.stepsToApprove") ?? "bước duyệt"}:
          </p>
          <ul className="list-decimal list-inside space-y-1 text-sm">
            {approvalSteps.map((s) => (
              <li key={s.id}>
                Bước {s.stepOrder}: {s.approverName || s.approverEmail} {s.status ? `(${s.status})` : ""}
              </li>
            ))}
          </ul>
        </CardContent>
      </Card>
    )}
    <Card>
      <CardHeader>
        <CardTitle>{formTitle ?? t("requestForm.create")}</CardTitle>
      </CardHeader>
      <CardContent>
        <div className="space-y-4">
          <div className="space-y-1">
            <Label>{t("requestForm.title")}</Label>
            <Input
              value={values.title}
              onChange={(e) =>
                onChange({ ...values, title: e.target.value })
              }
              placeholder={t("requestForm.title")}
            />
          </div>
          <div className="space-y-1">
            <Label>{t("requestForm.description")}</Label>
            <Textarea
              value={values.description}
              onChange={(e) =>
                onChange({ ...values, description: e.target.value })
              }
              placeholder={t("requestForm.description")}
            />
          </div>
          <div className="space-y-1">
            <Label>{t("requestForm.requestType")}</Label>
            {requestTypes.length > 0 ? (
              <Select
                value={values.requestType || "_"}
                onValueChange={(v) => onChange({ ...values, requestType: v === "_" ? "" : v, workflowTemplateId: (v === "_" ? "" : v).trim().toUpperCase() === "OTHER" ? values.workflowTemplateId : "" })}
              >
                <SelectTrigger>
                  <SelectValue placeholder={t("requestForm.requestTypePlaceholder") || "VD: Nghỉ phép, Tăng ca, Chi phí..."} />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="_">{t("requestForm.requestTypePlaceholder") || "— Chọn loại yêu cầu —"}</SelectItem>
                  {requestTypes.map((rt) => (
                    <SelectItem key={rt} value={rt}>{rt}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            ) : (
              <Input
                value={values.requestType}
                onChange={(e) =>
                  onChange({
                    ...values,
                    requestType: e.target.value,
                  })
                }
                placeholder={t("requestForm.requestTypePlaceholder") || "VD: Nghỉ phép, Tăng ca, Chi phí..."}
              />
            )}
          </div>
          <div className="space-y-1">
            <Label>{t("requestForm.department")}</Label>
            <Select
              value={values.department || "_"}
              onValueChange={(v) => onChange({ ...values, department: v === "_" ? "" : v, workflowTemplateId: "" })}
            >
              <SelectTrigger>
                <SelectValue placeholder={t("requestForm.departmentPlaceholder")} />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="_">{t("requestForm.noDepartment") || "— Không chọn —"}</SelectItem>
                {departments.map((d) => (
                  <SelectItem key={d.id} value={d.code}>{d.name} ({d.code})</SelectItem>
                ))}
              </SelectContent>
            </Select>
            <p className="text-xs text-muted-foreground">{t("requestForm.departmentHint")}</p>
          </div>
          {values.requestType?.trim().toUpperCase() === "OTHER" && values.department?.trim() && otherWorkflows.length > 0 && (
            <div className="space-y-1">
              <Label>{t("requestForm.otherWorkflow") ?? "Loại đơn khác (quy trình)"}</Label>
              <Select
                value={values.workflowTemplateId || "_"}
                onValueChange={(v) => onChange({ ...values, workflowTemplateId: v === "_" ? "" : v })}
              >
                <SelectTrigger>
                  <SelectValue placeholder={t("requestForm.otherWorkflowPlaceholder") ?? "— Chọn quy trình —"} />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="_">{t("requestForm.otherWorkflowPlaceholder") ?? "— Không chọn —"}</SelectItem>
                  {otherWorkflows.map((w) => (
                    <SelectItem key={w.id} value={w.id}>{w.name}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          )}
          <div className="space-y-1">
            <Label>{t("requestForm.deadline") || "Deadline (optional)"}</Label>
            <Input
              type="date"
              min={new Date().toISOString().slice(0, 10)}
              value={values.deadline}
              onChange={(e) =>
                onChange({ ...values, deadline: e.target.value })
              }
              className="transition-hover"
            />
            <p className="text-xs text-muted-foreground">{t("requestForm.deadlineHint") || "Nếu không chọn, hệ thống đặt mặc định sau 3 ngày. Quá hạn chưa phản hồi sẽ tự động từ chối."}</p>
          </div>
          {values.requestType?.toUpperCase() === "OVERTIME" && (
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-1">
                <Label>{t("requestForm.overtimeStart") || "Giờ bắt đầu"}</Label>
                <Input
                  type="time"
                  value={values.overtimeStart}
                  onChange={(e) =>
                    onChange({ ...values, overtimeStart: e.target.value })
                  }
                  className="transition-hover"
                />
              </div>
              <div className="space-y-1">
                <Label>{t("requestForm.overtimeEnd") || "Giờ kết thúc"}</Label>
                <Input
                  type="time"
                  value={values.overtimeEnd}
                  onChange={(e) =>
                    onChange({ ...values, overtimeEnd: e.target.value })
                  }
                  className="transition-hover"
                />
              </div>
            </div>
          )}
          {values.requestType?.toUpperCase() === "LEAVE" && (
            <>
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1">
                  <Label>{t("requestForm.fromDate") || "Từ ngày"}</Label>
                  <Input
                    type="date"
                    min={new Date().toISOString().slice(0, 10)}
                    value={values.fromDate}
                    onChange={(e) =>
                      onChange({ ...values, fromDate: e.target.value })
                    }
                    className="transition-hover"
                  />
                </div>
                <div className="space-y-1">
                  <Label>{t("requestForm.toDate") || "Đến ngày"}</Label>
                  <Input
                    type="date"
                    min={new Date().toISOString().slice(0, 10)}
                    value={values.toDate}
                    onChange={(e) =>
                      onChange({ ...values, toDate: e.target.value })
                    }
                    className="transition-hover"
                  />
                </div>
              </div>
              <div className="space-y-1">
                <Label>{t("requestForm.leaveType") || "Loại nghỉ"}</Label>
                <Select
                  value={values.leaveType}
                  onValueChange={(v) =>
                    onChange({ ...values, leaveType: v as LeaveType })
                  }
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="FULL_DAY">{t("leaveType.FULL_DAY") || "Trọn ngày"}</SelectItem>
                    <SelectItem value="HALF_DAY">{t("leaveType.HALF_DAY") || "Nửa ngày"}</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </>
          )}
          {isExpenseType && (
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-1">
                <Label>{t("workflow.minAmount") || "Số tiền tối thiểu"}</Label>
                <Input
                  type="number"
                  min={0}
                  value={values.minAmount ?? ""}
                  onChange={(e) =>
                    onChange({ ...values, minAmount: e.target.value })
                  }
                  placeholder={t("workflow.noLimit") || "Không giới hạn"}
                />
              </div>
              <div className="space-y-1">
                <Label>{t("workflow.maxAmount") || "Số tiền tối đa"}</Label>
                <Input
                  type="number"
                  min={0}
                  value={values.maxAmount ?? ""}
                  onChange={(e) =>
                    onChange({ ...values, maxAmount: e.target.value })
                  }
                  placeholder={t("workflow.noLimit") || "Không giới hạn"}
                />
              </div>
            </div>
          )}
          <Button
            className="w-full transition-hover active:scale-[0.98]"
            onClick={() => setConfirmOpen(true)}
            disabled={loading}
          >
            {loading ? t("common.saving") : (submitLabel ?? t("requestForm.create"))}
          </Button>
        </div>
      </CardContent>
    </Card>
    <ConfirmDialog
      open={confirmOpen}
      onOpenChange={setConfirmOpen}
      title={t("requestForm.confirmSubmit")}
      description=""
      cancelLabel={t("common.cancel")}
      confirmLabel={t("common.submit")}
      loading={loading}
      variant="default"
      onConfirm={() => { setConfirmOpen(false); onSubmit(); }}
    />
    </>
  );
}

