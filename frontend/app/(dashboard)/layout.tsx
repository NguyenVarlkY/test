"use client";

import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { useAuth } from "@/components/providers/AuthProvider";
import { useLocale } from "@/components/providers/LocaleProvider";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Chatbot } from "@/components/Chatbot";
import { GuideTour } from "@/components/GuideTour";
import { ReportBugButton } from "@/components/ReportBugButton";
import { NotificationsBell } from "@/components/NotificationsBell";
import { NetworkIndicator } from "@/components/NetworkIndicator";
import { getRoleClassName } from "@/lib/statusStyles";
import { getPendingSteps } from "@/lib/api/requests";

export default function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const { isAuthenticated, isInitialized, user, logout } = useAuth();
  const { locale, setLocale, t } = useLocale();
  const router = useRouter();
  const pathname = usePathname();
  const [pendingCount, setPendingCount] = useState<number | null>(null);
  const [sidebarExpanded, setSidebarExpanded] = useState(false);

  useEffect(() => {
    if (isInitialized && !isAuthenticated) {
      router.replace("/login");
    }
  }, [isInitialized, isAuthenticated, router]);

  const isApproverLike = user?.role === "ADMIN" || user?.role === "APPROVER";

  // Load number of pending approvals for badge (simple poll on mount)
  useEffect(() => {
    if (!isAuthenticated) return;
    getPendingSteps()
      .then((steps) => setPendingCount(steps.length))
      .catch(() => setPendingCount(null));
  }, [isAuthenticated]);

  if (!isInitialized || !isAuthenticated) {
    if (!isInitialized) {
      return (
        <div className="flex min-h-screen items-center justify-center bg-background">
          <div className="h-8 w-8 animate-spin rounded-full border-2 border-primary border-t-transparent" />
        </div>
      );
    }
    return null;
  }

  const isActive = (path: string) =>
    pathname === path ? "bg-accent text-accent-foreground" : "";

  return (
    <div className="flex h-screen bg-background text-foreground overflow-hidden">
      <aside
        className={`sticky top-0 flex h-screen flex-col border-r bg-card py-6 transition-all duration-300 ease-in-out overflow-hidden ${
          sidebarExpanded ? "w-64 px-4" : "w-16 px-2"
        }`}
        onMouseEnter={() => setSidebarExpanded(true)}
        onMouseLeave={() => setSidebarExpanded(false)}
        data-tour="sidebar"
      >
        {/* Row 1: Logo + Avatar + User info */}
        <div className={`mb-3 flex flex-col gap-2 ${!sidebarExpanded && "items-center"}`}>
          {sidebarExpanded && (
            <div className="shrink-0 px-1">
              {/* eslint-disable-next-line @next/next/no-img-element -- static logo */}
              <img src="/boostech-logo.svg" alt="Boostech" className="h-6 w-auto" />
            </div>
          )}
          <div className={`flex items-center gap-2 ${!sidebarExpanded && "justify-center"}`}>
            <div className="relative h-10 w-10 shrink-0 overflow-hidden rounded-full bg-muted">
              <div className="flex h-full w-full items-center justify-center text-base font-semibold text-muted-foreground">
                {user?.fullName?.charAt(0)?.toUpperCase() || "?"}
              </div>
            </div>
            {sidebarExpanded && (
              <div className="min-w-0 flex-1 overflow-hidden">
                <p className="truncate text-sm font-semibold leading-tight">{user?.fullName}</p>
                <p className="truncate text-xs text-muted-foreground">{user?.email}</p>
                <Badge variant="outline" className={`text-[11px] font-normal ${user?.role ? getRoleClassName(user.role) : ""}`}>
                  {user?.role === "ADMIN" ? (user?.superAdmin ? "Admin tổng" : "Admin phòng") : user?.role}
                </Badge>
              </div>
            )}
          </div>
        </div>
        {/* Row 2: Song ngữ + Dark mode + Chuông (tách riêng, dễ bấm) */}
        <div className={`mb-4 flex shrink-0 items-center gap-2 ${!sidebarExpanded ? "flex-col justify-center" : "flex-wrap"}`}>
          <Button
            variant={locale === "vi" ? "secondary" : "ghost"}
            size="sm"
            className="h-8 min-w-[2rem] shrink-0 text-xs"
            onClick={() => setLocale("vi")}
          >
            VI
          </Button>
          <Button
            variant={locale === "en" ? "secondary" : "ghost"}
            size="sm"
            className="h-8 min-w-[2rem] shrink-0 text-xs"
            onClick={() => setLocale("en")}
          >
            EN
          </Button>
          <Button
            variant="outline"
            size="icon"
            className="h-8 w-8 shrink-0"
            onClick={() => {
              if (typeof document === "undefined") return;
              const root = document.documentElement;
              const isDark = root.classList.contains("dark");
              if (isDark) {
                root.classList.remove("dark");
                localStorage.setItem("theme", "light");
              } else {
                root.classList.add("dark");
                localStorage.setItem("theme", "dark");
              }
            }}
            aria-label={t("nav.theme") || "Toggle theme"}
          >
            🌓
          </Button>
          <div className="shrink-0">
            <NotificationsBell compact={!sidebarExpanded} />
          </div>
        </div>
        <nav className="flex flex-1 flex-col gap-1">
          <button
            className={`rounded-md px-3 py-2 text-left text-sm transition-hover hover:bg-accent hover:text-accent-foreground active:scale-[0.98] ${isActive("/dashboard")} ${!sidebarExpanded ? "flex justify-center" : ""}`}
            onClick={() => router.push("/dashboard")}
            data-tour="nav-overview"
          >
            {sidebarExpanded ? t("nav.overview") : "📊"}
          </button>
          <button
            className={`rounded-md px-3 py-2 text-left text-sm transition-hover hover:bg-accent hover:text-accent-foreground active:scale-[0.98] ${isActive("/requests")} ${!sidebarExpanded ? "flex justify-center" : ""}`}
            onClick={() => router.push("/requests")}
            data-tour="nav-requests"
          >
            {sidebarExpanded ? t("nav.requests") : "📋"}
          </button>
          {isApproverLike && (
            <button
              className={`rounded-md px-3 py-2 text-left text-sm transition-hover hover:bg-accent hover:text-accent-foreground active:scale-[0.98] ${isActive("/approvals")} ${!sidebarExpanded ? "flex justify-center" : ""}`}
              onClick={() => router.push("/approvals")}
              data-tour="nav-approvals"
            >
              <span
                className={`inline-flex items-center ${
                  sidebarExpanded ? "w-full justify-between gap-2" : "flex-col gap-1"
                }`}
              >
                {sidebarExpanded ? <span>{t("nav.pendingApprovals")}</span> : <span>✅</span>}
                {pendingCount != null && pendingCount > 0 && (
                  <Badge
                    className={`px-2 py-0 text-[11px] leading-none ${
                      sidebarExpanded ? "" : "min-w-[1.5rem] justify-center text-center"
                    }`}
                  >
                    {pendingCount}
                  </Badge>
                )}
              </span>
            </button>
          )}
          {user?.role === "ADMIN" && user?.superAdmin && (
            <>
              <button
                className={`rounded-md px-3 py-2 text-left text-sm transition-hover hover:bg-accent hover:text-accent-foreground active:scale-[0.98] ${isActive("/admin/workflows")} ${!sidebarExpanded ? "flex justify-center" : ""}`}
                onClick={() => router.push("/admin/workflows")}
                data-tour="nav-workflows"
              >
                {sidebarExpanded ? (t("nav.workflows") || "Workflows") : "🧩"}
              </button>
              <button
                className={`rounded-md px-3 py-2 text-left text-sm transition-hover hover:bg-accent hover:text-accent-foreground active:scale-[0.98] ${isActive("/admin/users")} ${!sidebarExpanded ? "flex justify-center" : ""}`}
                onClick={() => router.push("/admin/users")}
                data-tour="nav-admin"
              >
                {sidebarExpanded ? t("nav.userManagement") : "⚙️"}
              </button>
              <button
                className={`rounded-md px-3 py-2 text-left text-sm transition-hover hover:bg-accent hover:text-accent-foreground active:scale-[0.98] ${isActive("/admin/docs")} ${!sidebarExpanded ? "flex justify-center" : ""}`}
                onClick={() => router.push("/admin/docs")}
              >
                {sidebarExpanded ? (t("nav.businessDocs") || "Tài liệu nghiệp vụ") : "📄"}
              </button>
            </>
          )}
          <button
            className={`rounded-md px-3 py-2 text-left text-sm transition-hover hover:bg-accent hover:text-accent-foreground active:scale-[0.98] ${isActive("/profile")} ${!sidebarExpanded ? "flex justify-center" : ""}`}
            onClick={() => router.push("/profile")}
            data-tour="nav-profile"
          >
            {sidebarExpanded ? t("nav.myProfile") : "👤"}
          </button>
          <button
            className={`rounded-md px-3 py-2 text-left text-sm transition-hover hover:bg-accent hover:text-accent-foreground active:scale-[0.98] ${isActive("/docs")} ${!sidebarExpanded ? "flex justify-center" : ""}`}
            onClick={() => router.push("/docs")}
            data-tour="nav-docs"
          >
            {sidebarExpanded ? t("nav.docs") : "📖"}
          </button>
        </nav>
        <div className={`mt-4 space-y-2 border-t pt-4 ${!sidebarExpanded ? "flex flex-col items-center" : ""}`}>
          <NetworkIndicator compact={!sidebarExpanded} />
          <GuideTour isAdmin={!!(user?.role === "ADMIN" && user?.superAdmin)} compact={!sidebarExpanded} />
          {/* <ReportBugButton compact={!sidebarExpanded} /> */}
          <Button
            variant="outline"
            size="sm"
            className={`${sidebarExpanded ? "w-full" : "w-10 p-0"}`}
            onClick={() => {
              logout();
              router.replace("/login");
            }}
          >
            {sidebarExpanded ? t("nav.signOut") : "🚪"}
          </Button>
        </div>
      </aside>
      <main className="flex-1 px-8 py-6 overflow-y-auto animate-fade-in" data-tour="main">
        <div className="mx-auto max-w-5xl space-y-6">
          {children}
        </div>
      </main>
      <Chatbot />
    </div>
  );
}

