// utils/token.ts hiện tại dùng Cookie
// Nhưng khi login có thể vẫn lưu vào localStorage

// Fix: đồng bộ cả 2 hoặc chọn 1 cái
// utils/token.ts — hỗ trợ cả 2 trong lúc chuyển đổi
import Cookies from "js-cookie";

const TOKEN_KEY = "auth_token";

export const saveToken = (token: string) => {
  Cookies.set(TOKEN_KEY, token, { expires: 1, sameSite: "strict" });
  localStorage.setItem(TOKEN_KEY, token); // giữ tạm để tương thích
};

export const getToken = (): string | undefined => {
  return Cookies.get(TOKEN_KEY)           // ưu tiên cookie
    ?? localStorage.getItem(TOKEN_KEY)    // fallback localStorage
    ?? undefined;
};

export const removeToken = () => {
  Cookies.remove(TOKEN_KEY);
  localStorage.removeItem(TOKEN_KEY);
};