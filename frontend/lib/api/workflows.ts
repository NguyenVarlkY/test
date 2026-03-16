import { apiClient, type ApiResponse } from "./client";

export type WorkflowStatus =
  | "DRAFT"
  | "PENDING_APPROVAL"
  | "APPROVED"
  | "REJECTED"
  | "INACTIVE";

export type ApproverType = "USER" | "ROLE" | "MANAGER" | "DEPARTMENT_HEAD";

export const APPROVER_TYPE_LABELS: Record<ApproverType, string> = {
  USER: "Người dùng cụ thể",
  ROLE: "Theo vai trò",
  MANAGER: "Trưởng phòng trực tiếp",
  DEPARTMENT_HEAD: "Trưởng bộ phận",
};

export interface WorkflowTemplateStep {
  id: string;
  stepOrder: number;
  approverType: ApproverType;
  /** Optional: department routing for this step */
  departmentId?: string;
  /** email (USER) | role name (ROLE) | null (MANAGER/DEPARTMENT_HEAD) */
  approverValue?: string;
  /** Human-readable label built by backend */
  approverLabel?: string;
  note?: string;
}

export interface WorkflowTemplate {
  id: string;
  name: string;
  description?: string;
  department: string;
  requestType: string;
  minAmount?: number;
  maxAmount?: number;
  status: WorkflowStatus;
  createdByEmail?: string;
  approvedByEmail?: string;
  approvedAt?: string;
  updatedAt?: string;
  steps: WorkflowTemplateStep[];
}

export interface WorkflowStepPayload {
  stepOrder: number;
  approverType: ApproverType;
  departmentId?: string;
  approverValue?: string;
  note?: string;
}

export interface WorkflowUpsertPayload {
  name: string;
  description?: string;
  department: string;
  requestType: string;
  minAmount?: number;
  maxAmount?: number;
  steps: WorkflowStepPayload[];
}

export interface WorkflowPage {
  content: WorkflowTemplate[];
  totalElements: number;
  totalPages: number;
  number: number;
  size: number;
}

export async function listWorkflows(): Promise<WorkflowTemplate[]> {
  const res = await apiClient.get<ApiResponse<WorkflowTemplate[]>>(
    "/api/admin/workflows",
  );
  return res.data.data;
}

/** Danh sách workflow APPROVED theo (department, requestType). Dùng cho OTHER (nhiều loại other). */
export async function getWorkflowsForRequest(department: string, requestType: string): Promise<WorkflowTemplate[]> {
  if (!department?.trim() || !requestType?.trim()) return [];
  const res = await apiClient.get<ApiResponse<WorkflowTemplate[]>>("/api/workflows/for-request", {
    params: { department: department.trim(), requestType: requestType.trim() },
  });
  const data = res.data?.data ?? res.data;
  return Array.isArray(data) ? data : [];
}

export async function searchWorkflows(params: {
  q?: string;
  status?: WorkflowStatus;
  department?: string;
  requestType?: string;
  page?: number;
  size?: number;
}): Promise<WorkflowPage> {
  const res = await apiClient.get<ApiResponse<WorkflowPage>>(
    "/api/admin/workflows",
    { params: { page: params.page ?? 0, size: params.size ?? 10, ...params } },
  );
  return res.data.data;
}

export async function createWorkflow(payload: WorkflowUpsertPayload): Promise<WorkflowTemplate> {
  const res = await apiClient.post<ApiResponse<WorkflowTemplate>>(
    "/api/admin/workflows",
    payload,
  );
  return res.data.data;
}

export async function updateWorkflow(id: string, payload: WorkflowUpsertPayload): Promise<WorkflowTemplate> {
  const res = await apiClient.put<ApiResponse<WorkflowTemplate>>(
    `/api/admin/workflows/${id}`,
    payload,
  );
  return res.data.data;
}

export async function submitWorkflow(id: string): Promise<WorkflowTemplate> {
  const res = await apiClient.post<ApiResponse<WorkflowTemplate>>(
    `/api/admin/workflows/${id}/submit`,
  );
  return res.data.data;
}

export async function deactivateWorkflow(id: string): Promise<void> {
  await apiClient.post<ApiResponse<null>>(`/api/admin/workflows/${id}/deactivate`);
}

export async function activateWorkflow(id: string): Promise<void> {
  await apiClient.post<ApiResponse<null>>(`/api/admin/workflows/${id}/activate`);
}

export async function listPendingWorkflows(): Promise<WorkflowTemplate[]> {
  const res = await apiClient.get<ApiResponse<WorkflowTemplate[]>>(
    "/api/workflows/pending",
  );
  return res.data.data;
}

export async function approveWorkflow(id: string, approved = true): Promise<WorkflowTemplate> {
  const res = await apiClient.post<ApiResponse<WorkflowTemplate>>(
    `/api/workflows/${id}/approve`,
    undefined,
    { params: { approved } },
  );
  return res.data.data;
}

export async function deleteWorkflow(id: string): Promise<void> {
  await apiClient.delete(`/api/admin/workflows/${id}`);
}

export async function lookupWorkflow(department: string, requestType: string): Promise<WorkflowTemplate | null> {
  const res = await apiClient.get<ApiResponse<WorkflowTemplate | null>>(
    "/api/workflows/lookup",
    { params: { department, requestType } },
  );
  return res.data.data;
}

export async function getRequestTypes(): Promise<string[]> {
  const res = await apiClient.get<ApiResponse<string[]>>("/api/workflows/request-types");
  return res.data.data ?? [];
}
