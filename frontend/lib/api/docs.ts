import { apiClient, type ApiResponse } from "./client";

export interface DocArticle {
  id: string;
  title: string;
  slug: string;
  content: string;
  sortOrder: number;
  active: boolean;
  locale?: string | null;
  createdAt: string;
}

function parseDocList(response: { data?: unknown }): DocArticle[] {
  const body = response?.data as Record<string, unknown> | undefined;
  if (!body) return [];
  const data = body.data ?? body.content ?? body;
  if (Array.isArray(data)) return data as DocArticle[];
  return [];
}

/** @param locale Optional "vi" | "en" to filter by locale (articles with locale=null show in all). */
export async function getDocs(locale?: string): Promise<DocArticle[]> {
  const params = locale ? { locale } : {};
  const response = await apiClient.get<ApiResponse<DocArticle[]>>("/api/docs", { params });
  const raw = (response.data as ApiResponse<DocArticle[]> | undefined)?.data;
  if (Array.isArray(raw)) return raw;
  return parseDocList(response);
}

export async function getAdminDocs(): Promise<DocArticle[]> {
  const response = await apiClient.get<ApiResponse<DocArticle[]>>("/api/admin/docs");
  const raw = (response.data as ApiResponse<DocArticle[]> | undefined)?.data;
  if (Array.isArray(raw)) return raw;
  return parseDocList(response);
}

export async function createDoc(payload: {
  title: string;
  slug: string;
  content?: string;
  sortOrder?: number;
  locale?: string | null;
}): Promise<DocArticle> {
  const response = await apiClient.post<ApiResponse<DocArticle>>("/api/admin/docs", payload);
  return response.data.data;
}

export async function updateDoc(
  id: string,
  payload: { title: string; slug: string; content?: string; sortOrder?: number; locale?: string | null }
): Promise<DocArticle> {
  const response = await apiClient.put<ApiResponse<DocArticle>>(`/api/admin/docs/${id}`, payload);
  return response.data.data;
}

/** Bật/tắt hiển thị (vô hiệu / kích hoạt lại). Phải vô hiệu trước khi được phép xóa. */
export async function setDocActive(id: string, active: boolean): Promise<DocArticle> {
  const response = await apiClient.put<ApiResponse<DocArticle>>(`/api/admin/docs/${id}/active`, { active });
  return response.data.data;
}

export async function deleteDoc(id: string): Promise<void> {
  await apiClient.delete(`/api/admin/docs/${id}`);
}
