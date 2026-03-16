import { apiClient, type ApiResponse } from "./client";

export type RequestStatus =
  | "DRAFT"
  | "PENDING"
  | "APPROVED"
  | "REJECTED"
  | "CANCELLED"
  | "WITHDRAWN";

/** Request type is custom text (no longer enum). */
export type RequestType = string;

export interface RequestResponse {
  id: string;
  title: string;
  description?: string;
  status: RequestStatus;
  requestType: string;
  createdByName: string;
  createdByEmail: string;
  createdAt: string;
  updatedAt: string;
  deadline?: string;
  fromDate?: string;
  toDate?: string;
  leaveType?: "FULL_DAY" | "HALF_DAY";
  overtimeStart?: string;
  overtimeEnd?: string;
  department?: string;
  minAmount?: number;
  maxAmount?: number;
  workflowTemplateId?: string;
}

export interface Paginated<T> {
  content: T[];
  totalElements: number;
  totalPages: number;
  number: number;
  size: number;
}

export interface CreateRequestPayload {
  title: string;
  description?: string;
  requestType: string;
  deadline?: string;
  fromDate?: string;
  toDate?: string;
  leaveType?: "FULL_DAY" | "HALF_DAY";
  overtimeStart?: string;
  overtimeEnd?: string;
  department?: string;
  minAmount?: number;
  maxAmount?: number;
  /** Khi requestType=OTHER: chọn workflow cụ thể (nhiều OTHER cùng department). */
  workflowTemplateId?: string;
}

export interface AssignApproverPayload {
  approverEmail: string;
  stepOrder: number;
}

export interface ApprovalActionPayload {
  action: "APPROVE" | "REJECT";
  comment?: string;
}

export async function getAllRequests(params?: {
  page?: number;
  size?: number;
}): Promise<Paginated<RequestResponse>> {
  const response = await apiClient.get<ApiResponse<Paginated<RequestResponse>>>(
    "/api/requests",
    { params },
  );
  return response.data.data;
}

/** Server-side search + filter + pagination. sort: createdAt,desc. Dates: yyyy-MM-dd */
export async function searchRequests(params?: {
  q?: string;
  mine?: boolean;
  status?: string;
  requestType?: string;
  createdFrom?: string;
  createdTo?: string;
  approvedFrom?: string;
  approvedTo?: string;
  page?: number;
  size?: number;
  sort?: string;
}): Promise<Paginated<RequestResponse>> {
  const response = await apiClient.get<ApiResponse<Paginated<RequestResponse>>>(
    "/api/requests/search",
    { params },
  );
  return response.data.data;
}

export async function getMyRequests(params?: {
  page?: number;
  size?: number;
}): Promise<Paginated<RequestResponse>> {
  const response = await apiClient.get<ApiResponse<Paginated<RequestResponse>>>(
    "/api/requests/my",
    { params },
  );
  return response.data.data;
}

export async function getMyPendingCount(): Promise<number> {
  const response = await apiClient.get<ApiResponse<number>>(
    "/api/requests/my/pending-count",
  );
  return response.data.data;
}

export async function getRequestById(
  id: string,
): Promise<RequestResponse> {
  const response = await apiClient.get<ApiResponse<RequestResponse>>(
    `/api/requests/${id}`,
  );
  return response.data.data;
}

export interface AuditLogItem {
  id: string;
  actionType: string;
  actorEmail: string;
  targetType: string;
  targetId: string;
  details?: string;
  ipAddress?: string | null;
  userAgent?: string | null;
  createdAt: string;
}

export async function getRequestAuditLogs(
  requestId: string,
  limit?: number,
): Promise<AuditLogItem[]> {
  const response = await apiClient.get<ApiResponse<AuditLogItem[]>>(
    `/api/requests/${requestId}/audit-logs`,
    { params: limit ? { limit } : {} },
  );
  return response.data.data;
}

export async function createRequest(
  payload: CreateRequestPayload,
): Promise<RequestResponse> {
  const response = await apiClient.post<ApiResponse<RequestResponse>>(
    "/api/requests",
    payload,
  );
  return response.data.data;
}

export async function updateRequest(
  id: string,
  payload: CreateRequestPayload,
): Promise<RequestResponse> {
  const response = await apiClient.put<ApiResponse<RequestResponse>>(
    `/api/requests/${id}`,
    payload,
  );
  return response.data.data;
}

export async function deleteRequest(id: string): Promise<void> {
  await apiClient.delete(`/api/requests/${id}`);
}

/**
 * Submit request: DRAFT -> PENDING.
 * Chi creator moi duoc goi. Backend se tu apply workflow template neu co.
 */
export async function submitRequest(id: string): Promise<RequestResponse> {
  const response = await apiClient.post<ApiResponse<RequestResponse>>(
    `/api/requests/${id}/submit`,
  );
  return response.data.data;
}

export async function assignApprover(
  id: string,
  payload: AssignApproverPayload,
): Promise<RequestResponse> {
  const response = await apiClient.put<ApiResponse<RequestResponse>>(
    `/api/requests/${id}/assign`,
    payload,
  );
  return response.data.data;
}

export interface ApprovalStep {
  id: string;
  requestId?: string;
  requestTitle?: string;
  stepOrder: number;
  approverEmail: string;
  approverName: string;
  status: "PENDING" | "WAITING" | "APPROVED" | "REJECTED" | "SKIPPED";
  actedAt?: string;
  note?: string;
  /** Ghi chú khi duyệt/từ chối (hiển thị cho người tạo request). */
  actionComment?: string | null;
}

export async function getSteps(
  requestId: string,
): Promise<ApprovalStep[]> {
  const response = await apiClient.get<ApiResponse<ApprovalStep[]>>(
    `/api/requests/${requestId}/steps`,
  );
  return response.data.data;
}

export async function addStep(params: {
  requestId: string;
  stepOrder: number;
  approverEmail: string;
  note?: string;
}): Promise<ApprovalStep> {
  const { requestId, ...body } = params;
  const response = await apiClient.post<ApiResponse<ApprovalStep>>(
    `/api/requests/${requestId}/steps`,
    body,
  );
  return response.data.data;
}

export async function actOnStep(params: {
  requestId: string;
  stepId: string;
  action: "APPROVE" | "REJECT";
  comment?: string;
}): Promise<ApprovalStep> {
  const { requestId, stepId, action, comment } = params;
  const response = await apiClient.post<ApiResponse<ApprovalStep>>(
    `/api/requests/${requestId}/steps/${stepId}/action`,
    { action, comment },
  );
  return response.data.data;
}

export async function getPendingSteps(): Promise<ApprovalStep[]> {
  try {
    const response = await apiClient.get<ApiResponse<ApprovalStep[]>>(
      "/api/approvals/pending",
    );
    const data = response.data?.data;
    return Array.isArray(data) ? data : [];
  } catch {
    return [];
  }
}

export async function bulkApproveSteps(stepIds: string[]): Promise<ApprovalStep[]> {
  const response = await apiClient.post<ApiResponse<ApprovalStep[]>>(
    "/api/approvals/bulk",
    { stepIds },
  );
  return response.data.data;
}

export interface RequestStats {
  pending: number;
  approved: number;
  rejected: number;
}

export interface RequestStatsByRange {
  today: number;
  last3Days: number;
  last7Days: number;
  last30Days: number;
}

export async function getRequestStats(): Promise<RequestStats> {
  try {
    const response = await apiClient.get<ApiResponse<RequestStats>>(
      "/api/requests/stats",
    );
    return response.data?.data ?? { pending: 0, approved: 0, rejected: 0 };
  } catch {
    return { pending: 0, approved: 0, rejected: 0 };
  }
}

export async function getRequestStatsByRange(): Promise<RequestStatsByRange> {
  try {
    const response = await apiClient.get<ApiResponse<RequestStatsByRange>>(
      "/api/requests/stats/range",
    );
    return response.data?.data ?? { today: 0, last3Days: 0, last7Days: 0, last30Days: 0 };
  } catch {
    return { today: 0, last3Days: 0, last7Days: 0, last30Days: 0 };
  }
}

export async function getNearDeadlineRequests(
  days = 3,
  mine = true,
): Promise<RequestResponse[]> {
  try {
    const response = await apiClient.get<ApiResponse<RequestResponse[]>>(
      "/api/requests/near-deadline",
      { params: { days, mine } },
    );
    return response.data?.data ?? [];
  } catch {
    return [];
  }
}



