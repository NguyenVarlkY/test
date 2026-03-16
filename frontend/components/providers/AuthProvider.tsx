"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";
import type { AuthUser } from "@/lib/api/auth";
import { getCurrentUser } from "@/lib/api/users";

/** Decode JWT payload (no signature verify) và check exp. */
function isTokenExpired(token: string): boolean {
  try {
    const payload = JSON.parse(atob(token.split(".")[1]));
    // exp là Unix seconds
    return typeof payload.exp === "number" && payload.exp * 1000 < Date.now();
  } catch {
    return true;
  }
}

interface AuthContextValue {
  user: AuthUser | null;
  isAuthenticated: boolean;
  isInitialized: boolean;
  login: (user: AuthUser) => void;
  logout: () => void;
  refreshUser: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | undefined>(
  undefined,
);

export function AuthProvider({
  children,
}: {
  children: React.ReactNode;
}) {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [isInitialized, setIsInitialized] = useState(false);

  useEffect(() => {
    if (typeof window === "undefined") return;
    const stored = window.localStorage.getItem("auth_user");
    const token = window.localStorage.getItem("auth_token");
    const apply = () => {
      if (stored && token) {
        if (isTokenExpired(token)) {
          // Token hết hạn → xóa ngay, không đợi API trả 401
          window.localStorage.removeItem("auth_user");
          window.localStorage.removeItem("auth_token");
          document.cookie = "token=; path=/; max-age=0";
        } else {
          try {
            const parsed: AuthUser = JSON.parse(stored);
            setUser({ ...parsed, token });
            const maxAgeSeconds = 60 * 60 * 24 * 7;
            document.cookie = `token=${token}; path=/; max-age=${maxAgeSeconds}; SameSite=Lax`;
          } catch {
            window.localStorage.removeItem("auth_user");
            window.localStorage.removeItem("auth_token");
          }
        }
      }
      setIsInitialized(true);
    };
    queueMicrotask(apply);
  }, []);

  const handleLogin = useCallback((nextUser: AuthUser) => {
    if (typeof window !== "undefined") {
      window.localStorage.setItem("auth_token", nextUser.token);
      window.localStorage.setItem(
        "auth_user",
        JSON.stringify({
          email: nextUser.email,
          fullName: nextUser.fullName,
          role: nextUser.role,
          department: nextUser.department ?? null,
          superAdmin: nextUser.superAdmin ?? false,
        }),
      );
      const maxAgeSeconds = 60 * 60 * 24 * 7; // 7 days
      document.cookie = `token=${nextUser.token}; path=/; max-age=${maxAgeSeconds}; SameSite=Lax`;
    }
    setUser(nextUser);
  }, []);

  const handleLogout = useCallback(() => {
    if (typeof window !== "undefined") {
      window.localStorage.removeItem("auth_token");
      window.localStorage.removeItem("auth_user");
      document.cookie = "token=; path=/; max-age=0";
    }
    setUser(null);
  }, []);

  const refreshUser = useCallback(async () => {
    if (typeof window === "undefined") return;
    const token = window.localStorage.getItem("auth_token");
    if (!token) return;
    try {
      const profile = await getCurrentUser();
      const next: AuthUser = {
        token,
        email: profile.email,
        fullName: profile.fullName,
        role: profile.role,
        department: profile.departmentName ?? null,
        superAdmin: profile.superAdmin ?? false,
      };
      window.localStorage.setItem(
        "auth_user",
        JSON.stringify({
          email: next.email,
          fullName: next.fullName,
          role: next.role,
          department: next.department ?? null,
          superAdmin: next.superAdmin ?? false,
        }),
      );
      setUser(next);
    } catch {
      handleLogout();
    }
  }, [handleLogout]);

  const value = useMemo<AuthContextValue>(
    () => ({
      user,
      isAuthenticated: !!user,
      isInitialized,
      login: handleLogin,
      logout: handleLogout,
      refreshUser,
    }),
    [user, isInitialized, handleLogin, handleLogout, refreshUser],
  );

  return (
    <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error("useAuth must be used within AuthProvider");
  }
  return ctx;
}

