import axios from "axios";

// Prefer explicit env; otherwise use same-origin (works behind reverse proxy / deployed env).
const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL ?? "";

export const apiClient = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    "Content-Type": "application/json",
  },
});

let _isRedirectingToLogin = false;

function isTokenExpired(token: string): boolean {
  try {
    const payload = JSON.parse(atob(token.split(".")[1]));
    return typeof payload.exp === "number" && payload.exp * 1000 < Date.now();
  } catch {
    return true;
  }
}

apiClient.interceptors.request.use((config) => {
  if (typeof window === "undefined") return config;

  const token = window.localStorage.getItem("auth_token");
  if (token) {
    // Check expiry client-side trước khi gửi request
    if (isTokenExpired(token) && !config.url?.includes("/api/auth/")) {
      if (!_isRedirectingToLogin) {
        _isRedirectingToLogin = true;
        window.localStorage.removeItem("auth_token");
        window.localStorage.removeItem("auth_user");
        document.cookie = "token=; path=/; max-age=0";
        window.location.href = "/login";
      }
      return Promise.reject(new Error("Token expired"));
    }
    config.headers = config.headers ?? {};
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

const HTTP_MESSAGES: Record<number, string> = {
  400: "Dữ liệu không hợp lệ. Vui lòng kiểm tra lại. / Invalid data. Please check.",
  401: "Phiên đăng nhập hết hạn. Vui lòng đăng nhập lại. / Session expired. Please sign in again.",
  403: "Bạn không có quyền thực hiện. / You do not have permission.",
  404: "Không tìm thấy. / Not found.",
  500: "Lỗi hệ thống. Vui lòng thử lại sau. / Server error. Please try again later.",
};

apiClient.interceptors.response.use(
  (res) => res,
  (err) => {
    const status = err?.response?.status ?? 500;

    // Token hết hạn: xóa localStorage và redirect về login (1 lần duy nhất)
    if (status === 401 && typeof window !== "undefined" && !_isRedirectingToLogin) {
      const isAuthEndpoint = err?.config?.url?.includes("/api/auth/");
      if (!isAuthEndpoint) {
        _isRedirectingToLogin = true;
        window.localStorage.removeItem("auth_token");
        window.localStorage.removeItem("auth_user");
        document.cookie = "token=; path=/; max-age=0";
        window.location.href = "/login";
      }
    }

    const serverMessage = err?.response?.data?.message;
    const fallback =
      (status != null && HTTP_MESSAGES[status]) ||
      HTTP_MESSAGES[500] ||
      "Lỗi kết nối. / Connection error.";
    const message =
      typeof serverMessage === "string" && serverMessage.trim()
        ? serverMessage
        : fallback;
    err.normalizedMessage = message;
    (err as { statusCode?: number }).statusCode = status;
    return Promise.reject(err);
  }
);

export interface ApiResponse<T> {
  success: boolean;
  message?: string;
  data: T;
  timestamp: string;
}

/** Lỗi từ API có thể có statusCode (400, 500, ...) do interceptor gắn vào. */
export type ApiError = Error & { statusCode?: number; normalizedMessage?: string };

/**
 * Lấy message lỗi từ catch block (err: unknown).
 * Ưu tiên: normalizedMessage (do interceptor gắn) > response.data.message > message.
 */
export function getApiErrorMessage(err: unknown): string | undefined {
  if (typeof err !== "object" || !err) return undefined;
  const e = err as {
    normalizedMessage?: string;
    response?: { data?: { message?: string } };
    message?: string;
  };
  return e.normalizedMessage ?? e.response?.data?.message ?? e.message;
}

/**
 * Chuyển hướng sang trang lỗi 400/500 khi gặp response tương ứng.
 * Dùng trong catch: catch (e) { redirectToErrorPage((e as ApiError).statusCode, router); }
 */
export function redirectToErrorPage(
  statusCode: number | undefined,
  router: { push: (url: string) => void }
): void {
  if (statusCode === 400) router.push("/400");
  else if (statusCode != null && statusCode >= 500) router.push("/500");
}

