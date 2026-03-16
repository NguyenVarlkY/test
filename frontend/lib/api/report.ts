import { apiClient, type ApiResponse } from "./client";

export interface ReportBugPayload {
  title: string;
  description?: string;
  steps?: string;
  browser?: string;
}

export interface ReportBugResult {
  sent: boolean;
  message?: string;
}

const REPORT_TIMEOUT_MS = 15000;

export async function reportBug(payload: ReportBugPayload): Promise<ReportBugResult> {
  const res = await apiClient.post<ApiResponse<ReportBugResult>>("/api/report/bug", payload, {
    timeout: REPORT_TIMEOUT_MS,
  });

  // Backend returns ApiResponse with data like: { sent: true } (Map<String,Object>).
  // Be defensive here because some environments may return slightly different shapes.
  const raw = res?.data as unknown;
  const api = raw as Partial<ApiResponse<unknown>> | undefined;

  const data = api?.data as { sent?: boolean; message?: string } | undefined;
  if (data && typeof data === "object" && typeof data.sent === "boolean") {
    return { sent: Boolean(data.sent), message: typeof data.message === "string" ? data.message : undefined };
  }

  // If success=true but data is missing, still treat as received.
  if (api && typeof api.success === "boolean" && api.success === true) {
    return { sent: true };
  }

  const msg = (api as { message?: string } | undefined)?.message;
  return { sent: false, message: msg ?? "Server did not return a valid response. Please try again." };
}
