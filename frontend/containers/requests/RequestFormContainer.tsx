"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { useFormik, type FormikHelpers } from "formik";
import * as Yup from "yup";
import { createRequest } from "@/lib/api/requests";
import { getApiErrorMessage } from "@/lib/api/client";
import { getDepartments, type Department } from "@/lib/api/admin";
import { getRequestTypes, getWorkflowsForRequest, type WorkflowTemplate } from "@/lib/api/workflows";
import { RequestFormView } from "@/presenters/requests/RequestFormView";
import { toast } from "@/hooks/use-toast";
import { useLocale } from "@/components/providers/LocaleProvider";

interface Values {
  title: string;
  description: string;
  requestType: string;
  deadline: string;
  fromDate: string;
  toDate: string;
  leaveType: "FULL_DAY" | "HALF_DAY";
  overtimeStart: string;
  overtimeEnd: string;
  department: string;
  minAmount: string;
  maxAmount: string;
  workflowTemplateId: string;
}

const initialValues: Values = {
  title: "",
  description: "",
  requestType: "",
  deadline: "",
  fromDate: "",
  toDate: "",
  leaveType: "FULL_DAY",
  overtimeStart: "",
  overtimeEnd: "",
  department: "",
  minAmount: "",
  maxAmount: "",
  workflowTemplateId: "",
};

export function RequestFormContainer() {
  const router = useRouter();
  const { t } = useLocale();
  const [departments, setDepartments] = useState<Department[]>([]);
  const [requestTypes, setRequestTypes] = useState<string[]>([]);
  const [otherWorkflows, setOtherWorkflows] = useState<WorkflowTemplate[]>([]);

  useEffect(() => {
    getDepartments().then(setDepartments).catch(() => {});
  }, []);
  useEffect(() => {
    getRequestTypes().then((arr) => setRequestTypes((arr ?? []).filter((rt) => rt.trim().toUpperCase() !== "OTHER"))).catch(() => {});
  }, []);

  const todayYmd = new Date().toISOString().slice(0, 10);

  const schema = Yup.object({
    title: Yup.string()
      .trim()
      .required(t("requestForm.titleRequired") || "Title is required"),
    description: Yup.string()
      .trim()
      .required(t("requestForm.descriptionRequired") || "Description is required"),
    requestType: Yup.string()
      .trim()
      .required(t("requestForm.requestTypeRequired") || "Request type is required"),
    department: Yup.string()
      .trim()
      .required(t("requestForm.departmentRequired") || "Department is required so approvers can be assigned from workflow"),
    deadline: Yup.string().when("requestType", {
      is: (val: string) => val?.toUpperCase() !== "LEAVE",
      then: (schema) =>
        schema.test(
          "deadline-not-past",
          t("requestForm.dateNotPast") || "Date cannot be in the past",
          (value) => {
            if (!value) return true;
            return value >= todayYmd;
          },
        ),
      otherwise: (schema) => schema.nullable(),
    }),
    fromDate: Yup.string().when("requestType", {
      is: (val: string) => val?.toUpperCase() === "LEAVE",
      then: (schema) =>
        schema
          .required(t("requestForm.fromDateRequired") || "From date is required")
          .test(
            "from-not-past",
            t("requestForm.dateNotPast") || "Date cannot be in the past",
            (value) => {
              if (!value) return true;
              return value >= todayYmd;
            },
          ),
      otherwise: (schema) => schema.notRequired(),
    }),
    toDate: Yup.string().when("requestType", {
      is: (val: string) => val?.toUpperCase() === "LEAVE",
      then: (schema) =>
        schema
          .required(t("requestForm.toDateRequired") || "To date is required")
          .test(
            "to-not-before-from",
            t("requestForm.toDateNotBeforeFrom") || "To date must be after or equal From date and not in the past",
            function (value) {
              const { fromDate } = this.parent as Values;
              if (!value) return true;
              if (value < todayYmd) return false;
              if (fromDate && value < fromDate) return false;
              return true;
            },
          ),
      otherwise: (schema) => schema.notRequired(),
    }),
    leaveType: Yup.mixed<"FULL_DAY" | "HALF_DAY">().when("requestType", {
      is: (val: string) => val?.toUpperCase() === "LEAVE",
      then: (schema) =>
        schema.required(t("requestForm.leaveTypeRequired") || "Leave type is required"),
      otherwise: (schema) => schema.notRequired(),
    }),
    overtimeStart: Yup.string().when("requestType", {
      is: (val: string) => val?.toUpperCase() === "OVERTIME",
      then: (schema) =>
        schema.required(t("requestForm.overtimeStartRequired") || "Start time is required"),
      otherwise: (schema) => schema.notRequired(),
    }),
    overtimeEnd: Yup.string()
      .when("requestType", {
        is: (val: string) => val?.toUpperCase() === "OVERTIME",
        then: (schema) =>
          schema.required(t("requestForm.overtimeEndRequired") || "End time is required"),
        otherwise: (schema) => schema.notRequired(),
      })
      .test("overtime-range", t("requestForm.overtimeRangeInvalid") || "End time must be after start time", function (value) {
        const { overtimeStart, requestType } = this.parent as Values;
        if (requestType?.toUpperCase() !== "OVERTIME" || !overtimeStart || !value) return true;
        return overtimeStart < value;
      }),
  });

  const formik = useFormik<Values>({
    initialValues,
    validationSchema: schema,
    validateOnBlur: false,
    validateOnChange: false,
    onSubmit: async (values: Values, { setSubmitting }: FormikHelpers<Values>) => {
      try {
        const created = await createRequest({
          title: values.title.trim(),
          description: values.description.trim(),
          requestType: values.requestType,
          department: values.department?.trim() || undefined,
          deadline: values.deadline ? `${values.deadline}T00:00:00` : undefined,
          fromDate: values.requestType?.toUpperCase() === "LEAVE" && values.fromDate ? `${values.fromDate}T00:00:00` : undefined,
          toDate: values.requestType?.toUpperCase() === "LEAVE" && values.toDate ? `${values.toDate}T23:59:59` : undefined,
          leaveType: values.requestType?.toUpperCase() === "LEAVE" ? values.leaveType : undefined,
          overtimeStart: values.requestType?.toUpperCase() === "OVERTIME" && values.overtimeStart ? values.overtimeStart : undefined,
          overtimeEnd: values.requestType?.toUpperCase() === "OVERTIME" && values.overtimeEnd ? values.overtimeEnd : undefined,
          minAmount: values.minAmount?.trim() ? Number(values.minAmount) : undefined,
          maxAmount: values.maxAmount?.trim() ? Number(values.maxAmount) : undefined,
          workflowTemplateId: isOther(values) && values.workflowTemplateId?.trim() ? values.workflowTemplateId.trim() : undefined,
        });
        toast({
          title: t("requestForm.created"),
          description: values.title,
        });
        router.push(`/requests/${created.id}`);
      } catch (err: unknown) {
        toast({
          title: t("requestForm.createFailed"),
          description: getApiErrorMessage(err) ?? t("requestForm.createErrorGeneric"),
          variant: "destructive",
        });
      } finally {
        setSubmitting(false);
      }
    },
  });

  const isOther = (values: Values) => (values.requestType ?? "").trim().toUpperCase() === "OTHER";
  const dept = (values: Values) => (values.department ?? "").trim();
  useEffect(() => {
    if (!isOther(formik.values) || !dept(formik.values)) {
      setOtherWorkflows([]);
      return;
    }
    getWorkflowsForRequest(dept(formik.values), "OTHER").then(setOtherWorkflows).catch(() => setOtherWorkflows([]));
  }, [formik.values.requestType, formik.values.department]);

  const handleSubmit = async () => {
    const errors = await formik.validateForm();
    if (Object.keys(errors).length > 0) {
      const firstKey = Object.keys(errors)[0] as keyof typeof errors;
      const message = (errors[firstKey] as string) || t("requestForm.createErrorGeneric");
      toast({
        title: t("requestForm.createFailed"),
        description: message,
        variant: "destructive",
      });
      return;
    }
    formik.submitForm();
  };

  return (
    <RequestFormView
      t={t}
      values={formik.values}
      onChange={formik.setValues}
      onSubmit={handleSubmit}
      loading={formik.isSubmitting}
      departments={departments}
      requestTypes={requestTypes}
      otherWorkflows={otherWorkflows}
    />
  );
}
