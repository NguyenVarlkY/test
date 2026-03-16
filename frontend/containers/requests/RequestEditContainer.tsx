"use client";

import { useRouter, useParams } from "next/navigation";
import { useEffect, useState } from "react";
import * as Yup from "yup";
import { getRequestById, getSteps, updateRequest, type ApprovalStep } from "@/lib/api/requests";
import { getApiErrorMessage } from "@/lib/api/client";
import { getRequestTypes, getWorkflowsForRequest, type WorkflowTemplate } from "@/lib/api/workflows";
import { getDepartments, type Department } from "@/lib/api/admin";
import { RequestFormView, type LeaveType } from "@/presenters/requests/RequestFormView";
import { useLocale } from "@/components/providers/LocaleProvider";
import { toast } from "@/hooks/use-toast";
import { Button } from "@/components/ui/button";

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

function toDateInput(value?: string | null): string {
  if (!value) return "";
  const d = value.slice(0, 10);
  return d || "";
}

export function RequestEditContainer() {
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const { t } = useLocale();
  const id = params?.id;

  const [, setRequest] = useState<Values | null>(null);
  const [values, setValues] = useState<Values | null>(null);
  const [steps, setSteps] = useState<ApprovalStep[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [departments, setDepartments] = useState<Department[]>([]);
  const [requestTypes, setRequestTypes] = useState<string[]>([]);
  const [otherWorkflows, setOtherWorkflows] = useState<WorkflowTemplate[]>([]);

  useEffect(() => {
    getDepartments().then(setDepartments).catch(() => {});
    getRequestTypes().then((arr) => setRequestTypes((arr ?? []).filter((rt) => rt.trim().toUpperCase() !== "OTHER"))).catch(() => {});
  }, []);

  useEffect(() => {
    if (!values) return;
    const rt = (values.requestType ?? "").trim().toUpperCase();
    const dept = (values.department ?? "").trim();
    if (rt !== "OTHER" || !dept) {
      setOtherWorkflows([]);
      return;
    }
    getWorkflowsForRequest(dept, "OTHER").then(setOtherWorkflows).catch(() => setOtherWorkflows([]));
  }, [values?.requestType, values?.department]);

  useEffect(() => {
    if (!id) return;
    Promise.all([getRequestById(String(id)), getSteps(String(id)).catch(() => [])])
      .then(([r, st]) => {
        const v: Values = {
          title: r.title ?? "",
          description: r.description ?? "",
          requestType: r.requestType ?? "",
          deadline: toDateInput(r.deadline),
          fromDate: toDateInput(r.fromDate),
          toDate: toDateInput(r.toDate),
          leaveType: (r.leaveType as LeaveType) ?? "FULL_DAY",
          overtimeStart: r.overtimeStart ?? "",
          overtimeEnd: r.overtimeEnd ?? "",
          department: r.department ?? "",
          minAmount: r.minAmount != null ? String(r.minAmount) : "",
          maxAmount: r.maxAmount != null ? String(r.maxAmount) : "",
          workflowTemplateId: r.workflowTemplateId ?? "",
        };
        setRequest(v);
        setValues(v);
        setSteps(st);
      })
      .catch((err: unknown) => {
        setError(getApiErrorMessage(err) ?? t("requests.loadError"));
      })
      .finally(() => setLoading(false));
  }, [id, t]);

  const schema = Yup.object({
    title: Yup.string().trim().required(t("requestForm.titleRequired") || "Title is required"),
    description: Yup.string().trim().required(t("requestForm.descriptionRequired") || "Description is required"),
    requestType: Yup.string().trim().required(t("requestForm.requestTypeRequired") || "Request type is required"),
    deadline: Yup.string(),
    fromDate: Yup.string(),
    toDate: Yup.string(),
    leaveType: Yup.mixed<LeaveType>().oneOf(["FULL_DAY", "HALF_DAY"]),
    overtimeStart: Yup.string(),
    overtimeEnd: Yup.string(),
    department: Yup.string(),
  });

  const handleSubmit = async () => {
    if (!id || !values) return;
    try {
      await schema.validate(values, { abortEarly: true });
    } catch (e: unknown) {
      const msg = (e as Error)?.message || t("requestForm.createErrorGeneric");
      toast({ title: t("requestForm.updateFailed"), description: msg, variant: "destructive" });
      return;
    }
    setSaving(true);
    try {
      await updateRequest(String(id), {
        title: values.title.trim(),
        description: values.description.trim(),
        requestType: values.requestType,
        deadline: values.requestType !== "LEAVE" && values.deadline ? `${values.deadline}T00:00:00` : undefined,
        fromDate: values.requestType === "LEAVE" && values.fromDate ? `${values.fromDate}T00:00:00` : undefined,
        toDate: values.requestType === "LEAVE" && values.toDate ? `${values.toDate}T23:59:59` : undefined,
        leaveType: values.requestType === "LEAVE" ? values.leaveType : undefined,
        overtimeStart: values.requestType === "OVERTIME" && values.overtimeStart ? values.overtimeStart : undefined,
        overtimeEnd: values.requestType === "OVERTIME" && values.overtimeEnd ? values.overtimeEnd : undefined,
        department: values.department?.trim() || undefined,
        minAmount: values.minAmount?.trim() ? Number(values.minAmount) : undefined,
        maxAmount: values.maxAmount?.trim() ? Number(values.maxAmount) : undefined,
        workflowTemplateId: (values.requestType ?? "").trim().toUpperCase() === "OTHER" && values.workflowTemplateId?.trim() ? values.workflowTemplateId.trim() : undefined,
      });
      toast({ title: t("requestForm.updated"), description: values.title });
      router.push(`/requests/${id}`);
    } catch (err: unknown) {
      toast({ title: t("requestForm.updateFailed"), description: getApiErrorMessage(err) ?? t("requestForm.createErrorGeneric"), variant: "destructive" });
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="space-y-4">
        <div className="h-10 w-48 animate-pulse rounded bg-muted" />
        <div className="h-64 animate-pulse rounded bg-muted" />
      </div>
    );
  }
  if (error || !values) {
    return (
      <div className="space-y-3">
        <p className="text-sm text-red-500">{error || t("requests.notFound")}</p>
        <Button size="sm" variant="outline" onClick={() => router.push("/requests")}>
          {t("requests.back")}
        </Button>
      </div>
    );
  }

  return (
    <RequestFormView
      t={t}
      values={values}
      onChange={setValues}
      onSubmit={handleSubmit}
      loading={saving}
      departments={departments}
      requestTypes={requestTypes}
      otherWorkflows={otherWorkflows}
      formTitle={t("requestForm.edit")}
      submitLabel={t("common.save")}
      approvalSteps={steps.map((s) => ({
        id: s.id,
        stepOrder: s.stepOrder,
        approverName: s.approverName,
        approverEmail: s.approverEmail,
        status: s.status,
      }))}
    />
  );
}
