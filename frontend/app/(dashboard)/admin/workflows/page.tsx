"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useLocale } from "@/components/providers/LocaleProvider";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { ConfirmDialog } from "@/components/ConfirmDialog";
import { toast } from "@/hooks/use-toast";
import { getApiErrorMessage } from "@/lib/api/client";
import { getDepartments, type Department } from "@/lib/api/admin";
import { getRoleClassName, getWorkflowStatusClassName, inactiveRowClassName } from "@/lib/statusStyles";
import { getApproverSuggestions, type UserSuggestion } from "@/lib/api/users";
import { ModuleAuditLog } from "@/components/ModuleAuditLog";
import {
  createWorkflow,
  deactivateWorkflow,
  activateWorkflow,
  deleteWorkflow,
  getRequestTypes,
  searchWorkflows,
  updateWorkflow,
  type ApproverType,
  type WorkflowTemplate,
  type WorkflowUpsertPayload,
  type WorkflowStatus,
  APPROVER_TYPE_LABELS,
} from "@/lib/api/workflows";

// ── Types ──────────────────────────────────────────────────────────

interface StepDraft {
  stepOrder: number;
  approverType: ApproverType;
  departmentId: string;
  approverValue: string;
  note: string;
}

const EMPTY_STEP = (): StepDraft => ({
  stepOrder: 1,
  approverType: "MANAGER",
  departmentId: "_none",
  approverValue: "",
  note: "",
});

/** approverType values that don't need a value field */
const NO_VALUE_TYPES: ApproverType[] = ["MANAGER", "DEPARTMENT_HEAD"];

/** Loại request cố định để form request hiện đúng UI (LEAVE/OVERTIME/EXPENSE/OTHER). */
const REQUEST_TYPE_OPTIONS = ["LEAVE", "OVERTIME", "EXPENSE"] as const;

// ── Helpers ────────────────────────────────────────────────────────

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function approverValueLabel(t: (k: string) => string, type: ApproverType): string {
  if (type === "USER") return t("workflow.approverValueLabelUser");
  if (type === "ROLE") return t("workflow.approverValueLabelRole");
  return "";
}

function approverValuePlaceholder(t: (k: string) => string, type: ApproverType): string {
  if (type === "USER") return t("workflow.approverValuePlaceholderUser");
  if (type === "ROLE") return t("workflow.approverValuePlaceholderRole");
  return "";
}

// ── Page ───────────────────────────────────────────────────────────

export default function AdminWorkflowsPage() {
  const { t } = useLocale();

  // ── List state ──────────────────────────────────────────────────
  const [items, setItems] = useState<WorkflowTemplate[]>([]);
  const [loading, setLoading] = useState(false);
  const [searchQ, setSearchQ] = useState("");
  const [filterStatus, setFilterStatus] = useState<WorkflowStatus | "">("");
  const [filterDept, setFilterDept] = useState("");
  const [filterRequestType, setFilterRequestType] = useState("");
  const [filterRequestTypes, setFilterRequestTypes] = useState<string[]>([]);
  const [workflowPage, setWorkflowPage] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [totalElements, setTotalElements] = useState(0);

  // ── Form state ──────────────────────────────────────────────────
  const [editing, setEditing] = useState<WorkflowTemplate | null>(null);
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [department, setDepartment] = useState("");
  const [requestType, setRequestType] = useState("");
  const [minAmount, setMinAmount] = useState("");
  const [maxAmount, setMaxAmount] = useState("");
  const [steps, setSteps] = useState<StepDraft[]>([EMPTY_STEP()]);

  // ── Autocomplete (USER type) ────────────────────────────────────
  const [departments, setDepartments] = useState<Department[]>([]);
  const [approverSuggestions, setApproverSuggestions] = useState<UserSuggestion[]>([]);
  const [activeStepIndex, setActiveStepIndex] = useState<number | null>(null);

  // ── Dialogs ────────────────────────────────────────────────────
  const [confirmDelete, setConfirmDelete] = useState<WorkflowTemplate | null>(null);
  const [deleteLoading, setDeleteLoading] = useState(false);
  const [confirmDeactivate, setConfirmDeactivate] = useState<WorkflowTemplate | null>(null);
  const [deactivateLoading, setDeactivateLoading] = useState(false);
  const [saveConfirmOpen, setSaveConfirmOpen] = useState(false);

  // ── Data loading ────────────────────────────────────────────────
  const reload = useCallback(async (pageOverride?: number) => {
    setLoading(true);
    const page = pageOverride ?? workflowPage;
    try {
      let res: { content: WorkflowTemplate[]; totalElements: number; totalPages: number; number: number; size: number };
      try {
        res = await searchWorkflows({
          q: searchQ.trim() || undefined,
          status: filterStatus || undefined,
          department: filterDept || undefined,
          requestType: filterRequestType || undefined,
          page,
          size: 10,
        });
      } catch (err) {
        toast({
          title: t("common.error") || "Error",
          description: getApiErrorMessage(err) || t("workflow.loadFailed") || "Could not load workflows",
          variant: "destructive",
        });
        res = { content: [], totalElements: 0, totalPages: 1, number: 0, size: 10 };
      }
      setItems(res.content ?? []);
      setTotalPages(Math.max(1, res.totalPages ?? 1));
      setTotalElements(res.totalElements ?? 0);
      if (pageOverride !== undefined) setWorkflowPage(pageOverride);
    } finally {
      setLoading(false);
    }
  }, [workflowPage, searchQ, filterStatus, filterDept, filterRequestType, t]);

  useEffect(() => {
    void reload();
    getDepartments().then(setDepartments).catch(() => {});
    getRequestTypes().then((arr) => setFilterRequestTypes((arr ?? []).filter((rt) => rt.trim().toUpperCase() !== "OTHER"))).catch(() => {});
  }, [reload]);

  // Load approver suggestions (ADMIN + APPROVER) once for USER-type steps
  useEffect(() => {
    getApproverSuggestions({})
      .then(setApproverSuggestions)
      .catch(() => setApproverSuggestions([]));
  }, []);

  // ── Form helpers ────────────────────────────────────────────────
  const isExpenseType = useMemo(() => {
    const rt = requestType.trim().toUpperCase();
    if (!rt) return false;
    return rt === "EXPENSE" || rt.includes("EXPENSE");
  }, [requestType]);
  const resetForm = () => {
    setEditing(null);
    setName("");
    setDescription("");
    setDepartment("");
    setRequestType("");
    setMinAmount("");
    setMaxAmount("");
    setSteps([EMPTY_STEP()]);
    setActiveStepIndex(null);
  };

  const edit = (w: WorkflowTemplate) => {
    setEditing(w);
    setName(w.name);
    setDescription(w.description ?? "");
    setDepartment(w.department);
    setRequestType(w.requestType);
    setMinAmount(w.minAmount != null ? String(w.minAmount) : "");
    setMaxAmount(w.maxAmount != null ? String(w.maxAmount) : "");
    setSteps(
      w.steps.length
        ? w.steps.map((s) => ({
            stepOrder: s.stepOrder,
            approverType: s.approverType,
            departmentId: s.departmentId ?? "_none",
            approverValue: s.approverValue ?? "",
            note: s.note ?? "",
          }))
        : [EMPTY_STEP()],
    );
    setActiveStepIndex(null);
  };

  const updateStep = (idx: number, patch: Partial<StepDraft>) => {
    setSteps((prev) => prev.map((s, i) => (i === idx ? { ...s, ...patch } : s)));
  };

  // ── Payload ─────────────────────────────────────────────────────
  const payload = useMemo((): WorkflowUpsertPayload => ({
    name: name.trim(),
    description: description.trim() || undefined,
    department: department.trim(),
    requestType: requestType.trim(),
    minAmount: isExpenseType && minAmount.trim() ? Number(minAmount) : undefined,
    maxAmount: isExpenseType && maxAmount.trim() ? (() => { const n = Number(maxAmount); return n > 0 ? n : undefined; })() : undefined,
    steps: steps.map((s) => ({
      stepOrder: s.stepOrder,
      approverType: s.approverType,
      departmentId: s.departmentId && s.departmentId !== "_none" ? s.departmentId : undefined,
      approverValue: NO_VALUE_TYPES.includes(s.approverType)
        ? undefined
        : s.approverValue.trim() || undefined,
      note: s.note.trim() || undefined,
    })),
  }), [name, description, department, requestType, minAmount, maxAmount, steps, isExpenseType]);

  // ── Validation ──────────────────────────────────────────────────
  const validateForm = (): boolean => {
    if (!payload.name) {
      toast({ title: t("common.error"), description: t("workflow.nameRequired"), variant: "destructive" });
      return false;
    }
    if (!payload.department) {
      toast({ title: t("common.error"), description: t("workflow.departmentRequired"), variant: "destructive" });
      return false;
    }
    if (!payload.requestType) {
      toast({ title: t("common.error"), description: t("workflow.requestTypeRequired"), variant: "destructive" });
      return false;
    }
    const minRaw = isExpenseType ? minAmount.trim() : "";
    const maxRaw = isExpenseType ? maxAmount.trim() : "";
    if (minRaw) {
      const v = Number(minRaw);
      if (Number.isNaN(v) || v < 0) {
        toast({ title: t("common.error"), description: t("workflow.minAmountInvalid"), variant: "destructive" });
        return false;
      }
    }
    if (maxRaw) {
      const v = Number(maxRaw);
      if (Number.isNaN(v) || v <= 0) {
        toast({ title: t("common.error"), description: t("workflow.maxAmountInvalid"), variant: "destructive" });
        return false;
      }
    }
    if (minRaw && maxRaw) {
      const minV = Number(minRaw);
      const maxV = Number(maxRaw);
      if (!Number.isNaN(minV) && !Number.isNaN(maxV) && maxV < minV) {
        toast({ title: t("common.error"), description: t("workflow.maxAmountMustBeGteMin"), variant: "destructive" });
        return false;
      }
    }
    const orders = new Set<number>();
    for (const s of payload.steps) {
      if (!s.stepOrder || s.stepOrder < 1) {
        toast({ title: t("common.error"), description: t("workflow.stepOrderInvalid"), variant: "destructive" });
        return false;
      }
      if (orders.has(s.stepOrder)) {
        toast({ title: t("common.error"), description: t("workflow.stepOrderDuplicate", { order: String(s.stepOrder) }), variant: "destructive" });
        return false;
      }
      orders.add(s.stepOrder);
      if (s.approverType === "USER") {
        if (!s.approverValue?.trim()) {
          toast({ title: t("common.error"), description: t("workflow.stepEmailRequired", { step: String(s.stepOrder) }), variant: "destructive" });
          return false;
        }
        if (!EMAIL_REGEX.test(s.approverValue.trim())) {
          toast({ title: t("common.error"), description: t("workflow.stepEmailInvalid", { step: String(s.stepOrder) }), variant: "destructive" });
          return false;
        }
      }
      if (s.approverType === "ROLE" && !s.approverValue) {
        toast({ title: t("common.error"), description: t("workflow.stepRoleRequired", { step: String(s.stepOrder) }), variant: "destructive" });
        return false;
      }
    }
    return true;
  };

  // ── Save ────────────────────────────────────────────────────────
  const save = async () => {
    if (!validateForm()) return;
    setLoading(true);
    try {
      const saved = editing
        ? await updateWorkflow(editing.id, payload)
        : await createWorkflow(payload);
      toast({ title: t("workflow.saved"), description: saved.name });
      resetForm();
      await reload();
    } catch (err) {
      toast({ title: t("workflow.saveFailed"), description: getApiErrorMessage(err) ?? t("common.unknownError"), variant: "destructive" });
    } finally {
      setLoading(false);
    }
  };

  // ── Delete ──────────────────────────────────────────────────────
  const doRemove = async () => {
    if (!confirmDelete) return;
    setDeleteLoading(true);
    try {
      await deleteWorkflow(confirmDelete.id);
      toast({ title: t("workflow.deleted"), description: confirmDelete.name });
      setConfirmDelete(null);
      await reload();
    } catch (err) {
      toast({ title: t("workflow.deleteFailed"), description: getApiErrorMessage(err), variant: "destructive" });
    } finally {
      setDeleteLoading(false);
    }
  };

  const doDeactivate = async () => {
    if (!confirmDeactivate) return;
    setDeactivateLoading(true);
    try {
      await deactivateWorkflow(confirmDeactivate.id);
      toast({ title: t("workflow.deactivated"), description: confirmDeactivate.name });
      setConfirmDeactivate(null);
      await reload();
    } catch (err) {
      toast({ title: t("common.failed"), description: getApiErrorMessage(err), variant: "destructive" });
    } finally {
      setDeactivateLoading(false);
    }
  };

  // ── Render ──────────────────────────────────────────────────────
  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-semibold">{t("workflow.title")}</h2>
          <p className="text-sm text-muted-foreground">{t("workflow.subtitle")}</p>
        </div>
        <Button
          variant="outline"
          size="sm"
          disabled={loading}
          onClick={() => void reload(0)}
        >
          {t("common.refresh")}
        </Button>
      </div>

      {/* ── Filter bar ─────────────────────────────────────────── */}
      <div className="flex flex-wrap items-center gap-2">
        <Input
          placeholder={t("common.search")}
          className="w-48"
          value={searchQ}
          onChange={(e) => setSearchQ(e.target.value)}
          onKeyDown={(e) => e.key === "Enter" && void reload(0)}
        />
        <Select value={filterStatus || "_"} onValueChange={(v) => setFilterStatus(v === "_" ? "" : (v as WorkflowStatus))}>
          <SelectTrigger className="w-40">
            <SelectValue placeholder={t("workflow.status")} />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="_">{t("common.all")}</SelectItem>
            {(["DRAFT", "APPROVED", "REJECTED", "INACTIVE"] as WorkflowStatus[]).map((s) => (
              <SelectItem key={s} value={s}>{s}</SelectItem>
            ))}
          </SelectContent>
        </Select>
        <Select value={filterDept || "_"} onValueChange={(v) => setFilterDept(v === "_" ? "" : v)}>
          <SelectTrigger className="w-40">
            <SelectValue placeholder={t("workflow.department")} />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="_">{t("common.all")}</SelectItem>
            {departments.map((d) => (
              <SelectItem key={d.id} value={d.code}>{d.name}</SelectItem>
            ))}
          </SelectContent>
        </Select>
        <Select value={filterRequestType || "_all"} onValueChange={(v) => setFilterRequestType(v === "_all" ? "" : v)}>
          <SelectTrigger className="w-36">
            <SelectValue placeholder={t("workflow.requestType")} />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="_all">{t("common.all")}</SelectItem>
            {filterRequestTypes.map((rt) => (
              <SelectItem key={rt} value={rt}>{t(`requestType.${rt}`) ?? rt}</SelectItem>
            ))}
          </SelectContent>
        </Select>
        <Button size="sm" variant="outline" onClick={() => void reload(0)} disabled={loading}>
          {t("common.search")}
        </Button>
      </div>

      <div className="grid gap-6 md:grid-cols-[1.3fr,1fr] items-start">

        {/* ── Create / Edit form ─────────────────────────────── */}
        <Card className="md:sticky md:top-4">
          <CardHeader>
            <CardTitle>{editing ? t("workflow.edit") : t("workflow.create")}</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">

            {/* Name */}
            <div className="space-y-1">
              <Label>{t("workflow.name")} <span className="text-destructive">*</span></Label>
              <Input
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder={t("workflow.namePlaceholder")}
              />
            </div>

            {/* Department */}
            <div className="space-y-1">
              <Label>{t("workflow.department")} <span className="text-destructive">*</span></Label>
              <Select value={department} onValueChange={setDepartment}>
                <SelectTrigger>
                  <SelectValue placeholder={t("workflow.departmentPlaceholder")} />
                </SelectTrigger>
                <SelectContent>
                  {departments.map((d) => (
                    <SelectItem key={d.id} value={d.code}>{d.name} ({d.code})</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            {/* Request type */}
            <div className="space-y-1">
              <Label>{t("workflow.requestType")} <span className="text-destructive">*</span></Label>
              <Select
                value={requestType || "_"}
                onValueChange={(v) => setRequestType(v === "_" ? "" : v)}
              >
                <SelectTrigger>
                  <SelectValue placeholder={t("workflow.requestTypePlaceholder")} />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="_">{t("workflow.selectTypePlaceholder")}</SelectItem>
                  {REQUEST_TYPE_OPTIONS.map((opt) => (
                    <SelectItem key={opt} value={opt}>{t(`requestType.${opt}`) ?? opt}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            {/* Description */}
            <div className="space-y-1">
              <Label>{t("workflow.descriptionLabel")}</Label>
              <Textarea
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder={t("workflow.descriptionPlaceholder")}
                className="min-h-[64px]"
              />
            </div>

            {/* Amount range (only for EXPENSE-type workflows) */}
            {isExpenseType && (
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1">
                  <Label>{t("workflow.minAmount")}</Label>
                  <Input
                    type="number"
                    min={0}
                    value={minAmount}
                    onChange={(e) => setMinAmount(e.target.value)}
                    placeholder={t("workflow.noLimit")}
                  />
                </div>
                <div className="space-y-1">
                  <Label>{t("workflow.maxAmount")}</Label>
                  <Input
                    type="number"
                    min={0}
                    value={maxAmount}
                    onChange={(e) => setMaxAmount(e.target.value)}
                    placeholder={t("workflow.noLimit")}
                  />
                </div>
              </div>
            )}

            {/* Steps */}
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <div>
                  <Label>{t("workflow.steps")}</Label>
                  <p className="text-xs text-muted-foreground mt-0.5">
                    {t("workflow.stepsHint")}
                  </p>
                </div>
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() =>
                    setSteps((prev) => [
                      ...prev,
                      { ...EMPTY_STEP(), stepOrder: prev.length + 1 },
                    ])
                  }
                  >
                  + {t("workflow.addStep")}
                </Button>
              </div>

              <div className="space-y-3">
                {steps.map((s, idx) => (
                  <StepEditor
                    key={idx}
                    idx={idx}
                    step={s}
                    isActive={activeStepIndex === idx}
                    suggestions={approverSuggestions}
                    departments={departments}
                    onActivate={() => setActiveStepIndex(idx)}
                    onDeactivate={() => setActiveStepIndex((cur) => (cur === idx ? null : cur))}
                    onChange={(patch) => updateStep(idx, patch)}
                    onRemove={() => setSteps((prev) => prev.filter((_, i) => i !== idx))}
                  />
                ))}
              </div>
            </div>

            {/* Actions */}
            <div className="flex gap-2 pt-1">
              <Button onClick={() => setSaveConfirmOpen(true)} disabled={loading}>
                {editing ? t("workflow.edit") : t("workflow.create")}
              </Button>
              <Button variant="outline" onClick={resetForm} disabled={loading}>
                {t("common.cancel")}
              </Button>
            </div>
          </CardContent>
        </Card>

        {/* ── List ──────────────────────────────────────────────── */}
        <div className="space-y-3 min-h-0">
          <Card>
            <CardHeader>
              <CardTitle>{t("workflow.list")}</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3 max-h-[calc(100vh-12rem)] overflow-y-auto">
              {items.length === 0 ? (
                <p className="text-sm text-muted-foreground">{t("workflow.none")}</p>
              ) : (
                <ul className="space-y-2">
                  {items.map((w, index) => (
                    <li
                      key={w.id}
                      role="button"
                      tabIndex={0}
                      className={`rounded-md border p-3 space-y-2 cursor-pointer hover:bg-muted/50 ${w.status === "INACTIVE" ? inactiveRowClassName : ""}`}
                      onClick={() => edit(w)}
                      onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); edit(w); } }}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <div className="flex items-center gap-2">
                            <span className="text-muted-foreground text-xs font-mono">{index + 1}.</span>
                            <p className="font-medium truncate">{w.name}</p>
                          </div>
                          <p className="text-xs text-muted-foreground mt-0.5">
                            {w.department} · {w.requestType}
                            {(w.minAmount != null || w.maxAmount != null) && (
                              <span className="ml-1">
                                ({w.minAmount != null ? `≥${w.minAmount.toLocaleString()}` : ""}
                                {w.minAmount != null && w.maxAmount != null ? " – " : ""}
                                {w.maxAmount != null ? `<${w.maxAmount.toLocaleString()}` : ""})
                              </span>
                            )}
                          </p>
                          {w.description && (
                            <p className="text-xs text-muted-foreground mt-0.5 line-clamp-1">{w.description}</p>
                          )}
                        </div>
                        <Badge variant="outline" className={getWorkflowStatusClassName(w.status) + " shrink-0"}>{w.status}</Badge>
                      </div>

                      {/* Steps summary */}
                      {w.steps.length > 0 && (
                        <div className="space-y-1">
                          {w.steps.map((s) => (
                            <div key={s.id} className="flex items-center gap-2 text-xs">
                              <span className="text-muted-foreground w-14 shrink-0">Bước {s.stepOrder}</span>
                              <span className="font-medium">{APPROVER_TYPE_LABELS[s.approverType]}</span>
                              {s.approverLabel && (
                                <span className="text-muted-foreground truncate">— {s.approverLabel}</span>
                              )}
                            </div>
                          ))}
                        </div>
                      )}

                      <div className="flex flex-wrap gap-2 pt-1" onClick={(e) => e.stopPropagation()}>
                        {w.status !== "APPROVED" && (
                          <Button size="sm" variant="destructive" onClick={() => setConfirmDelete(w)} disabled={loading}>
                            {t("workflow.deleteButton")}
                          </Button>
                        )}
                        {w.status === "APPROVED" && (
                          <Button size="sm" variant="destructive" onClick={() => setConfirmDeactivate(w)} disabled={loading}>
                            {t("workflow.deactivateButton")}
                          </Button>
                        )}
                        {w.status === "INACTIVE" && (
                          <Button size="sm" className="bg-emerald-600 hover:bg-emerald-700 text-white" disabled={loading}
                            onClick={async () => {
                              setLoading(true);
                              try {
                                await activateWorkflow(w.id);
                                await reload();
                                toast({ title: t("workflow.activated"), description: w.name });
                              } catch (err) {
                                toast({ title: t("common.failed"), description: getApiErrorMessage(err), variant: "destructive" });
                              } finally {
                                setLoading(false);
                              }
                            }}
                          >
                            {t("workflow.activateButton")}
                          </Button>
                        )}
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </CardContent>
          </Card>

          {/* Pagination */}
          <div className="flex items-center justify-between text-sm text-muted-foreground">
            <span>{t("workflow.totalPageInfo", { total: totalElements, page: String(workflowPage + 1), pages: String(totalPages) })}</span>
            <div className="flex gap-2">
              <Button size="sm" variant="outline" disabled={workflowPage === 0 || loading} onClick={() => void reload(workflowPage - 1)}>
                {t("workflow.prevPage")}
              </Button>
              <Button size="sm" variant="outline" disabled={workflowPage + 1 >= totalPages || loading} onClick={() => void reload(workflowPage + 1)}>
                {t("workflow.nextPage")}
              </Button>
            </div>
          </div>
        </div>
      </div>

      <ModuleAuditLog targetType="WORKFLOW" />

      {/* ── Confirm dialogs ────────────────────────────────────── */}
      <ConfirmDialog
        open={!!confirmDelete}
        onOpenChange={(open) => !open && setConfirmDelete(null)}
        title={t("workflow.deleteConfirmTitle")}
        description={confirmDelete ? t("confirm.deleteWorkflowDesc", { name: confirmDelete.name }) : ""}
        cancelLabel={t("common.cancel")}
        confirmLabel={t("workflow.deleteButton")}
        variant="destructive"
        loading={deleteLoading}
        onConfirm={doRemove}
      />
      <ConfirmDialog
        open={!!confirmDeactivate}
        onOpenChange={(open) => !open && setConfirmDeactivate(null)}
        title={t("workflow.deactivateConfirmTitle")}
        description={confirmDeactivate ? t("workflow.deactivateConfirmDesc") : ""}
        cancelLabel={t("common.cancel")}
        confirmLabel={t("workflow.deactivateButton")}
        variant="destructive"
        loading={deactivateLoading}
        onConfirm={doDeactivate}
      />
      <ConfirmDialog
        open={saveConfirmOpen}
        onOpenChange={setSaveConfirmOpen}
        title={editing ? t("workflow.edit") : t("workflow.create")}
        description={t("workflow.saveConfirmDesc")}
        cancelLabel={t("common.cancel")}
        confirmLabel={t("common.save")}
        loading={loading}
        onConfirm={() => { setSaveConfirmOpen(false); void save(); }}
      />
    </div>
  );
}

// ── StepEditor component ───────────────────────────────────────────

interface StepEditorProps {
  idx: number;
  step: StepDraft;
  isActive: boolean;
  suggestions: UserSuggestion[];
  departments: Department[];
  onActivate: () => void;
  onDeactivate: () => void;
  onChange: (patch: Partial<StepDraft>) => void;
  onRemove: () => void;
}

function StepEditor({
  idx,
  step,
  isActive,
  suggestions,
  departments,
  onActivate,
  onDeactivate,
  onChange,
  onRemove,
}: StepEditorProps) {
  const { t } = useLocale();
  const needsValue = !NO_VALUE_TYPES.includes(step.approverType);
  const [candidateUsers, setCandidateUsers] = useState<UserSuggestion[]>([]);
  const [candidatesLoading, setCandidatesLoading] = useState(false);
  const suggestionListRef = useRef<HTMLUListElement>(null);

  useEffect(() => {
    let cancelled = false;
    const departmentId =
      step.departmentId && step.departmentId !== "_none" ? step.departmentId : undefined;
    setCandidatesLoading(true);
    getApproverSuggestions({ departmentId })
      .then((res) => {
        if (cancelled) return;
        setCandidateUsers(res ?? []);
      })
      .catch(() => {
        if (cancelled) return;
        setCandidateUsers([]);
      })
      .finally(() => {
        if (cancelled) return;
        setCandidatesLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [step.departmentId]);

  const filteredSuggestions = useMemo(() => {
    if (step.approverType !== "USER") return [];
    const q = step.approverValue.trim().toLowerCase();
    return suggestions.filter(
      (u) =>
        !q ||
        u.email.toLowerCase().includes(q) ||
        u.fullName.toLowerCase().includes(q),
    );
  }, [step.approverType, step.approverValue, suggestions]);

  const possibleApprovers = useMemo(() => {
    // For USER type, show only the exact email match (if any) to help confirm.
    if (step.approverType === "USER") {
      const email = step.approverValue.trim().toLowerCase();
      if (!email) return [];
      return (candidateUsers.length ? candidateUsers : suggestions).filter(
        (u) => u.email.toLowerCase() === email,
      );
    }

    if (step.approverType === "MANAGER") {
      const approvers = candidateUsers.filter((u) => u.role === "APPROVER");
      if (approvers.length > 0) return approvers;
      return candidateUsers.filter((u) => u.superAdmin === true);
    }

    if (step.approverType === "DEPARTMENT_HEAD") {
      return candidateUsers.filter((u) => u.role === "ADMIN");
    }

    if (step.approverType === "ROLE") {
      const role = step.approverValue.trim().toUpperCase();
      if (role === "ADMIN" || role === "APPROVER") {
        return candidateUsers.filter((u) => u.role === role);
      }
      return [];
    }

    return [];
  }, [step.approverType, step.approverValue, candidateUsers, suggestions]);

  return (
    <div className="rounded-md border p-3 space-y-3 bg-muted/20">
      <div className="flex items-center justify-between">
        <span className="text-sm font-medium">
          {t("workflow.stepLabel")} {idx + 1}
        </span>
        <Button size="sm" variant="ghost" className="h-6 px-2 text-xs" onClick={onRemove}>
          {t("common.delete")}
        </Button>
      </div>

      <div className="grid grid-cols-[80px,1fr] gap-2">
        {/* Order */}
        <div className="space-y-1">
          <Label className="text-xs">{t("workflow.stepOrder")}</Label>
          <Input
            type="number"
            min={1}
            value={step.stepOrder}
            onChange={(e) => onChange({ stepOrder: Number(e.target.value) || 1 })}
            className="h-8"
          />
        </div>

        {/* Approver type */}
        <div className="space-y-1">
          <Label className="text-xs">{t("workflow.approverTypeLabel")}</Label>
          <Select
            value={step.approverType}
            onValueChange={(v) =>
              onChange({
                approverType: v as ApproverType,
                approverValue: "",
              })
            }
          >
            <SelectTrigger className="h-8">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {(Object.keys(APPROVER_TYPE_LABELS) as ApproverType[])
                .filter((type) => type !== "ROLE")
                .map((type) => (
                  <SelectItem key={type} value={type}>
                    {APPROVER_TYPE_LABELS[type]}
                  </SelectItem>
                ))}
            </SelectContent>
          </Select>
        </div>
      </div>

      {/* Step Department (optional) — ẩn khi chọn Trưởng bộ phận (DEPARTMENT_HEAD) */}
      {step.approverType !== "USER" && step.approverType !== "DEPARTMENT_HEAD" && (
      <div className="space-y-1">
        <Label className="text-xs">{t("workflow.stepDepartment")}</Label>
        <Select
          value={step.departmentId}
          onValueChange={(v) => onChange({ departmentId: v })}
        >
          <SelectTrigger className="h-8">
            <SelectValue placeholder={t("workflow.departmentPlaceholder")} />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="_none">
              {t("workflow.stepDepartmentNone")}
            </SelectItem>
            {departments.map((d) => (
              <SelectItem key={d.id} value={d.id}>{d.name} ({d.code})</SelectItem>
            ))}
          </SelectContent>
        </Select>
        <p className="text-[11px] text-muted-foreground">
          {t("workflow.stepDepartmentHint")}
        </p>
      </div>
      )}

      {/* Value field — only for USER and ROLE */}
      {needsValue && (
        <div className="space-y-1 relative">
          <Label className="text-xs">{approverValueLabel(t, step.approverType)}</Label>
          <Input
            value={step.approverValue}
            placeholder={approverValuePlaceholder(t, step.approverType)}
            className="h-8"
            onFocus={onActivate}
            onBlur={(e) => {
              if (e.relatedTarget && suggestionListRef.current?.contains(e.relatedTarget as Node)) return;
              setTimeout(onDeactivate, 150);
            }}
            onChange={(e) => onChange({ approverValue: e.target.value })}
          />
          {/* Email autocomplete for USER type */}
          {step.approverType === "USER" && isActive && filteredSuggestions.length > 0 && (
            <ul ref={suggestionListRef} className="absolute z-10 mt-1 w-full rounded-md border bg-popover py-1 shadow-md max-h-44 overflow-auto text-sm">
              {filteredSuggestions.map((u) => (
                <li key={u.id}>
                  <button
                    type="button"
                    className="w-full px-3 py-2 text-left hover:bg-accent flex flex-col"
                    onMouseDown={(e) => {
                      e.preventDefault();
                      e.stopPropagation();
                      onChange({ approverValue: u.email });
                      onDeactivate();
                    }}
                  >
                    <span className="font-medium">{u.fullName}</span>
                    <span className="text-xs text-muted-foreground">{u.email} · {u.role}</span>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}

      {/* Note */}
      <div className="space-y-1">
        <Label className="text-xs">{t("workflow.stepNote")}</Label>
        <Textarea
          value={step.note}
          onChange={(e) => onChange({ note: e.target.value })}
          placeholder={t("workflow.stepNotePlaceholder")}
          className="min-h-[52px] text-sm"
        />
      </div>

      {/* Possible approvers preview */}
      {step.approverType !== "USER" && (
        <div className="rounded-md border bg-background/60 p-2">
          <div className="flex items-center justify-between gap-2">
            <p className="text-xs font-medium">{t("workflow.possibleApprovers")}</p>
            {candidatesLoading && (
              <span className="text-[11px] text-muted-foreground">{t("common.loading")}</span>
            )}
          </div>
          {possibleApprovers.length === 0 ? (
            <p className="mt-1 text-[11px] text-muted-foreground">
              {t("workflow.noMatchingUsers")}
            </p>
          ) : (
            <ul className="mt-1 space-y-1">
              {possibleApprovers.slice(0, 5).map((u) => (
                <li key={u.id} className="flex items-center justify-between gap-2 text-xs">
                  <span className="truncate">
                    <span className="font-medium">{u.fullName}</span>{" "}
                    <span className="text-muted-foreground">({u.email})</span>
                  </span>
                  <Badge variant="outline" className={`text-[11px] ${getRoleClassName(u.role)}`}>{u.role}</Badge>
                </li>
              ))}
              {possibleApprovers.length > 5 && (
                <li className="text-[11px] text-muted-foreground">
                  {t("workflow.morePeople", { n: possibleApprovers.length - 5 })}
                </li>
              )}
            </ul>
          )}
        </div>
      )}
    </div>
  );
}
