import { apiClient, type ApiResponse } from "./client";

export type RoleType = "ADMIN" | "APPROVER" | "REQUESTER";

export interface UserResponse {
  id: string;
  email: string;
  fullName: string;
  role: RoleType;
  roleName?: string;
  active: boolean;
  createdAt: string;
  departmentId?: string | null;
  departmentName?: string | null;
  phone?: string;
  dateOfBirth?: string | null;
  gender?: string | null;
  language?: string | null;
  jobTitleId?: string | null;
  jobTitleName?: string | null;
  address?: string | null;
  country?: string | null;
  superAdmin?: boolean | null;
}

export interface CreateUserPayload {
  email: string;
  fullName: string;
  role: RoleType;
  departmentId?: string | null;
  jobTitleId?: string | null;
  password?: string;
}

export interface UpdateUserAdminPayload {
  fullName?: string;
  email?: string;
  phone?: string;
  departmentId?: string | null;
  role?: RoleType;
  active?: boolean;
  dateOfBirth?: string;
  gender?: string;
  jobTitleId?: string | null;
  address?: string;
  country?: string;
  /** Chỉ admin tổng mới set được. true = xem mọi request/pending. */
  superAdmin?: boolean | null;
}

export interface Paginated<T> {
  content: T[];
  totalElements: number;
  totalPages: number;
  number: number;
  size: number;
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

/** targetType: WORKFLOW | DOC | USER | DELEGATION - lọc theo khu vực. */
export async function getAdminAuditLogs(params?: {
  page?: number;
  size?: number;
  targetType?: string;
}): Promise<Paginated<AuditLogItem>> {
  const response = await apiClient.get<ApiResponse<Paginated<AuditLogItem>>>(
    "/api/admin/audit-logs",
    { params: { ...params, sort: "createdAt,desc" } },
  );
  return response.data.data;
}

export async function getAdminUsers(params?: {
  q?: string;
  role?: RoleType;
  active?: boolean;
  page?: number;
  size?: number;
  sort?: string;
}): Promise<Paginated<UserResponse>> {
  const response = await apiClient.get<ApiResponse<Paginated<UserResponse>>>(
    "/api/admin/users",
    { params },
  );
  return response.data.data;
}

export async function getAdminUserById(id: string): Promise<UserResponse> {
  const response = await apiClient.get<ApiResponse<UserResponse>>(
    `/api/admin/users/${id}`,
  );
  return response.data.data;
}

export async function changeUserRole(
  userId: string,
  role: RoleType,
): Promise<UserResponse> {
  const response = await apiClient.put<ApiResponse<UserResponse>>(
    `/api/admin/users/${userId}/role`,
    { role },
  );
  return response.data.data;
}

export async function toggleUserActive(
  userId: string,
): Promise<UserResponse> {
  const response = await apiClient.put<ApiResponse<UserResponse>>(
    `/api/admin/users/${userId}/toggle-active`,
  );
  return response.data.data;
}

export async function createUser(payload: CreateUserPayload): Promise<UserResponse> {
  const response = await apiClient.post<ApiResponse<UserResponse>>("/api/admin/users", payload);
  return response.data.data;
}

export async function updateUserAdmin(userId: string, payload: UpdateUserAdminPayload): Promise<UserResponse> {
  const response = await apiClient.put<ApiResponse<UserResponse>>(`/api/admin/users/${userId}`, payload);
  return response.data.data;
}

export async function deleteUser(userId: string): Promise<void> {
  await apiClient.delete(`/api/admin/users/${userId}`);
}

export async function resetUserPassword(userId: string, password: string): Promise<void> {
  await apiClient.put(`/api/admin/users/${userId}/password`, { password });
}

export interface Department {
  id: string;
  code: string;
  name: string;
  active: boolean;
}

export async function getDepartments(): Promise<Department[]> {
  const response = await apiClient.get<ApiResponse<Department[]>>("/api/departments");
  return response.data.data;
}

export async function createDepartment(payload: { code: string; name: string }): Promise<Department> {
  const response = await apiClient.post<ApiResponse<Department>>("/api/departments", payload);
  return response.data.data;
}

export async function updateDepartment(id: string, payload: { code: string; name: string }): Promise<Department> {
  const response = await apiClient.put<ApiResponse<Department>>(`/api/departments/${id}`, payload);
  return response.data.data;
}

export async function deleteDepartment(id: string): Promise<void> {
  await apiClient.delete(`/api/departments/${id}`);
}

export interface JobTitle {
  id: string;
  code: string;
  name: string;
  active: boolean;
}

export async function getJobTitles(): Promise<JobTitle[]> {
  const response = await apiClient.get<ApiResponse<JobTitle[]>>("/api/job-titles");
  return response.data.data;
}

export async function createJobTitle(payload: { code: string; name: string }): Promise<JobTitle> {
  const response = await apiClient.post<ApiResponse<JobTitle>>("/api/job-titles", payload);
  return response.data.data;
}

export async function updateJobTitle(id: string, payload: { code: string; name: string }): Promise<JobTitle> {
  const response = await apiClient.put<ApiResponse<JobTitle>>(`/api/job-titles/${id}`, payload);
  return response.data.data;
}

export async function deleteJobTitle(id: string): Promise<void> {
  await apiClient.delete(`/api/job-titles/${id}`);
}
