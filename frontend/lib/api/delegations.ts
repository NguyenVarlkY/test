import { apiClient, type ApiResponse } from "./client";
import type { AuditLogItem, Paginated } from "./admin";

export interface DelegationResponse {
  id: string;
  delegatorEmail: string;
  delegatorName: string;
  delegateEmail: string;
  delegateName: string;
  startAt: string;
  endAt: string;
  createdAt: string;
}

export interface CreateDelegationPayload {
  delegateEmail: string;
  startAt: string;
  endAt: string;
}

export interface UpdateDelegationPayload {
  startAt: string;
  endAt: string;
}

export async function getDelegations(role: "delegator" | "delegate" = "delegator"): Promise<DelegationResponse[]> {
  const res = await apiClient.get<ApiResponse<DelegationResponse[]>>("/api/delegations", {
    params: { role },
  });
  const data = res.data?.data ?? res.data;
  return Array.isArray(data) ? data : [];
}

export async function getDelegationById(id: string): Promise<DelegationResponse> {
  const res = await apiClient.get<ApiResponse<DelegationResponse>>(`/api/delegations/${id}`);
  return res.data?.data ?? res.data;
}

export async function createDelegation(payload: CreateDelegationPayload): Promise<DelegationResponse> {
  const res = await apiClient.post<ApiResponse<DelegationResponse>>("/api/delegations", payload);
  return res.data?.data ?? res.data;
}

export async function updateDelegation(id: string, payload: UpdateDelegationPayload): Promise<DelegationResponse> {
  const res = await apiClient.put<ApiResponse<DelegationResponse>>(`/api/delegations/${id}`, payload);
  return res.data?.data ?? res.data;
}

export async function deleteDelegation(id: string): Promise<void> {
  await apiClient.delete(`/api/delegations/${id}`);
}

/** Audit log ủy quyền của user hiện tại (create/update/delete do mình thực hiện). Dùng cho trang Delegation khi user không phải super admin. */
export async function getDelegationAuditLogs(params?: {
  page?: number;
  size?: number;
}): Promise<Paginated<AuditLogItem>> {
  const response = await apiClient.get<ApiResponse<Paginated<AuditLogItem>>>(
    "/api/delegations/audit-logs",
    { params: { ...params, sort: "createdAt,desc" } },
  );
  return response.data.data;
}
