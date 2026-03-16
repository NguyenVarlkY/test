import { apiClient, type ApiResponse } from "./client";

export interface AuthUser {
  token: string;
  email: string;
  fullName: string;
  role: string;
  department?: string | null;
  /** Admin tổng: xem mọi request/pending. Admin phòng: chỉ phòng mình. */
  superAdmin?: boolean;
}

export interface LoginPayload {
  email: string;
  password: string;
}

export interface RegisterPayload {
  fullName: string;
  email: string;
  password: string;
}

export async function login(payload: LoginPayload): Promise<AuthUser> {
  const response = await apiClient.post<ApiResponse<AuthUser>>(
    "/api/auth/login",
    payload,
  );
  return response.data.data;
}

export async function register(
  payload: RegisterPayload,
): Promise<AuthUser> {
  const response = await apiClient.post<ApiResponse<AuthUser>>(
    "/api/auth/register",
    payload,
  );
  return response.data.data;
}

export async function hasAdmin(): Promise<boolean> {
  const response = await apiClient.get<ApiResponse<boolean>>("/api/auth/has-admin");
  return response.data.data;
}

export async function forgotPassword(email: string): Promise<void> {
  await apiClient.post<ApiResponse<null>>("/api/auth/forgot-password", {
    email,
  });
}

export interface ResetPasswordPayload {
  token: string;
  newPassword: string;
}

export async function resetPassword(
  payload: ResetPasswordPayload,
): Promise<void> {
  await apiClient.post<ApiResponse<null>>("/api/auth/reset-password", payload);
}

