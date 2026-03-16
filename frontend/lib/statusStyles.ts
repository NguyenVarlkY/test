/**
 * Màu status thống nhất toàn web.
 * Request: APPROVED=xanh lá, REJECTED=đỏ, PENDING=vàng/cam, DRAFT=xám.
 * Approval (step): APPROVED=xanh lá, REJECTED=đỏ, PENDING=vàng/cam, WAITING=xanh dương, SKIPPED=xám.
 */

export type RequestStatusType =
  | "DRAFT"
  | "PENDING"
  | "APPROVED"
  | "REJECTED"
  | "CANCELLED"
  | "WITHDRAWN";

export type StepStatusType =
  | "PENDING"
  | "WAITING"
  | "APPROVED"
  | "REJECTED"
  | "SKIPPED";

/** Tailwind class cho Badge request status (dùng với variant="outline" hoặc override). */
export function getRequestStatusClassName(status: RequestStatusType): string {
  switch (status) {
    case "APPROVED":
      return "border-emerald-500/50 bg-emerald-500/15 text-emerald-700 dark:text-emerald-400 dark:bg-emerald-500/20";
    case "REJECTED":
      return "border-red-500/50 bg-red-500/15 text-red-700 dark:text-red-400 dark:bg-red-500/20";
    case "PENDING":
      return "border-amber-500/50 bg-amber-500/15 text-amber-700 dark:text-amber-400 dark:bg-amber-500/20";
    case "DRAFT":
      return "border-slate-400/50 bg-slate-500/10 text-slate-600 dark:text-slate-400 dark:bg-slate-500/20";
    case "CANCELLED":
    case "WITHDRAWN":
      return "border-muted-foreground/40 bg-muted/50 text-muted-foreground";
    default:
      return "border-muted-foreground/40 bg-muted/50 text-muted-foreground";
  }
}

/** Tailwind class cho Badge step status (approval). */
export function getStepStatusClassName(status: StepStatusType): string {
  switch (status) {
    case "APPROVED":
      return "border-emerald-500/50 bg-emerald-500/15 text-emerald-700 dark:text-emerald-400 dark:bg-emerald-500/20";
    case "REJECTED":
      return "border-red-500/50 bg-red-500/15 text-red-700 dark:text-red-400 dark:bg-red-500/20";
    case "PENDING":
      return "border-amber-500/50 bg-amber-500/15 text-amber-700 dark:text-amber-400 dark:bg-amber-500/20";
    case "WAITING":
      return "border-sky-500/50 bg-sky-500/15 text-sky-700 dark:text-sky-400 dark:bg-sky-500/20";
    case "SKIPPED":
      return "border-slate-400/40 bg-slate-500/10 text-slate-600 dark:text-slate-400 dark:bg-slate-500/15";
    default:
      return "border-muted-foreground/40 bg-muted/50 text-muted-foreground";
  }
}

/** Class cho ô step trong stepper (không phải Badge). */
export function getStepStepperClassName(status: StepStatusType): string {
  switch (status) {
    case "APPROVED":
      return "bg-emerald-500/20 text-emerald-700 dark:text-emerald-400";
    case "REJECTED":
      return "bg-rose-500/20 text-rose-700 dark:text-rose-400";
    case "PENDING":
      return "bg-amber-500/20 text-amber-700 dark:text-amber-400";
    case "WAITING":
      return "bg-sky-500/20 text-sky-700 dark:text-sky-400";
    case "SKIPPED":
      return "bg-slate-500/15 text-slate-600 dark:text-slate-400";
    default:
      return "bg-muted text-muted-foreground";
  }
}

/** Workflow template status (admin). */
export type WorkflowStatusType =
  | "DRAFT"
  | "PENDING_APPROVAL"
  | "APPROVED"
  | "REJECTED"
  | "INACTIVE";

export function getWorkflowStatusClassName(status: WorkflowStatusType): string {
  switch (status) {
    case "APPROVED":
      return "border-emerald-500/50 bg-emerald-500/15 text-emerald-700 dark:text-emerald-400 dark:bg-emerald-500/20";
    case "REJECTED":
      return "border-red-500/50 bg-red-500/15 text-red-700 dark:text-red-400 dark:bg-red-500/20";
    case "PENDING_APPROVAL":
      return "border-amber-500/50 bg-amber-500/15 text-amber-700 dark:text-amber-400 dark:bg-amber-500/20";
    case "DRAFT":
      return "border-slate-400/50 bg-slate-500/10 text-slate-600 dark:text-slate-400 dark:bg-slate-500/20";
    case "INACTIVE":
      return "border-muted-foreground/40 bg-muted/50 text-muted-foreground";
    default:
      return "border-muted-foreground/40 bg-muted/50 text-muted-foreground";
  }
}

/** Tailwind class cho Badge trạng thái doc (visible = đang hiển thị, hidden = ẩn/vô hiệu). */
export function getDocStatusClassName(active: boolean): string {
  return active
    ? "border-emerald-500/50 bg-emerald-500/15 text-emerald-700 dark:text-emerald-400 dark:bg-emerald-500/20"
    : "border-muted-foreground/40 bg-muted/50 text-muted-foreground";
}

/** Tailwind class cho Badge active/inactive (user, doc). Active = xanh lá, Inactive = xám. */
export function getActiveStatusClassName(active: boolean): string {
  return active
    ? "border-emerald-500/50 bg-emerald-500/15 text-emerald-700 dark:text-emerald-400 dark:bg-emerald-500/20"
    : "border-slate-400/40 bg-slate-500/10 text-slate-600 dark:text-slate-400 dark:bg-slate-500/20";
}

/** Class cho hàng (TableRow) khi item inactive — nền nhạt, chữ mờ. */
export const inactiveRowClassName = "bg-muted/30 text-muted-foreground";

/** Tailwind class cho Badge role (ADMIN, APPROVER, REQUESTER). */
export function getRoleClassName(role: string): string {
  const r = (role ?? "").trim().toUpperCase();
  switch (r) {
    case "ADMIN":
      return "border-violet-500/50 bg-violet-500/15 text-violet-700 dark:text-violet-400 dark:bg-violet-500/20";
    case "APPROVER":
      return "border-sky-500/50 bg-sky-500/15 text-sky-700 dark:text-sky-400 dark:bg-sky-500/20";
    case "REQUESTER":
      return "border-slate-500/50 bg-slate-500/15 text-slate-600 dark:text-slate-400 dark:bg-slate-500/20";
    default:
      return "border-muted-foreground/40 bg-muted/50 text-muted-foreground";
  }
}

/** Tailwind class cho Badge request type (LEAVE, OVERTIME, EXPENSE, OTHER). */
export function getRequestTypeClassName(requestType: string): string {
  const t = (requestType ?? "").trim().toUpperCase();
  switch (t) {
    case "LEAVE":
      return "border-teal-500/50 bg-teal-500/15 text-teal-700 dark:text-teal-400 dark:bg-teal-500/20";
    case "OVERTIME":
      return "border-violet-500/50 bg-violet-500/15 text-violet-700 dark:text-violet-400 dark:bg-violet-500/20";
    case "EXPENSE":
      return "border-orange-500/50 bg-orange-500/15 text-orange-700 dark:text-orange-400 dark:bg-orange-500/20";
    case "OTHER":
      return "border-slate-400/50 bg-slate-500/10 text-slate-600 dark:text-slate-400 dark:bg-slate-500/20";
    default:
      return "border-muted-foreground/40 bg-muted/50 text-muted-foreground";
  }
}
