import { apiClient, type ApiResponse } from "./client";

export type RoleType = "ADMIN" | "APPROVER" | "REQUESTER";

export interface UserSuggestion {
  id: string;
  fullName: string;
  email: string;
  role: RoleType;
  superAdmin?: boolean;
}

export interface UserProfile {
  id: string;
  email: string;
  fullName: string;
  role: RoleType;
  active: boolean;
  createdAt: string;
  phone?: string | null;
  departmentId?: string | null;
  departmentName?: string | null;
  dateOfBirth?: string | null;
  gender?: string | null;
  language?: string | null;
  jobTitleId?: string | null;
  jobTitleName?: string | null;
  address?: string | null;
  country?: string | null;
  superAdmin?: boolean | null;
}

export async function getApproverSuggestions(params?: { q?: string; departmentId?: string }): Promise<UserSuggestion[]> {
  const q = params?.q?.trim();
  const departmentId = params?.departmentId?.trim();
  const response = await apiClient.get<ApiResponse<UserSuggestion[]>>(
    "/api/users/approvers",
    { params: { ...(q ? { q } : {}), ...(departmentId ? { departmentId } : {}) } },
  );
  return response.data.data;
}

/** Gợi ý người được ủy quyền: cùng phòng gồm REQUESTER + APPROVER + ADMIN. */
export async function getDelegationSuggestions(params?: { q?: string; departmentId?: string }): Promise<UserSuggestion[]> {
  const q = params?.q?.trim();
  const departmentId = params?.departmentId?.trim();
  const response = await apiClient.get<ApiResponse<UserSuggestion[]>>(
    "/api/users/delegation-suggestions",
    { params: { ...(q ? { q } : {}), ...(departmentId ? { departmentId } : {}) } },
  );
  return response.data.data;
}

export async function getCurrentUser(): Promise<UserProfile> {
  const response = await apiClient.get<ApiResponse<UserProfile>>(
    "/api/users/me",
  );
  return response.data.data;
}

export async function updateCurrentUser(payload: {
  fullName: string;
  email?: string;
  phone?: string;
  departmentId?: string | null;
  dateOfBirth?: string;
  gender?: string;
  language?: string;
  jobTitleId?: string | null;
  address?: string;
  country?: string;
}): Promise<UserProfile> {
  const response = await apiClient.put<ApiResponse<UserProfile>>(
    "/api/users/me",
    payload,
  );
  return response.data.data;
}

export async function changePassword(payload: {
  currentPassword: string;
  newPassword: string;
}): Promise<void> {
  await apiClient.put<ApiResponse<void>>("/api/users/me/password", payload);
}



