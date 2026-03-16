"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { useRequests } from "@/hooks/useRequests";
import { RequestListView } from "@/presenters/requests/RequestListView";
import { Button } from "@/components/ui/button";
import { useLocale } from "@/components/providers/LocaleProvider";
import { exportRequestsToExcel } from "@/lib/exportExcel";
import { getRequestTypes } from "@/lib/api/workflows";
import type { RequestStatus } from "@/lib/api/requests";

interface Props {
  initialMode?: "all" | "mine";
  initialStatus?: RequestStatus | null;
}

export function RequestListContainer({ initialMode, initialStatus }: Props) {
  const { t } = useLocale();
  const router = useRouter();
  const searchRef = useRef<HTMLInputElement>(null);
  const [requestTypes, setRequestTypes] = useState<string[]>([]);
  useEffect(() => {
    getRequestTypes().then((arr) => setRequestTypes((arr ?? []).filter((rt) => rt.trim().toUpperCase() !== "OTHER"))).catch(() => {});
  }, []);
  const {
    mode,
    data,
    page,
    size: pageSize,
    loading,
    error,
    statusFilter,
    typeFilter,
    createdFrom,
    createdTo,
    approvedFrom,
    approvedTo,
    sortBy,
    setStatusFilter,
    setTypeFilter,
    setCreatedFrom,
    setCreatedTo,
    setApprovedFrom,
    setApprovedTo,
    setPage,
    changeMode,
    changePage,
    changeSort,
    reload,
    applySearchAndFilter,
  } = useRequests({ mode: initialMode });

  // Apply initial filters when arriving from notifications (mine + PENDING)
  useEffect(() => {
    if (initialMode === "mine" && mode !== "mine") {
      changeMode("mine");
    }
  }, [initialMode, mode, changeMode]);

  useEffect(() => {
    if (initialStatus === "PENDING") {
      setStatusFilter("PENDING");
      setPage(0);
      applySearchAndFilter(searchRef.current?.value?.trim() ?? "");
    }
  }, [initialStatus, setStatusFilter, setPage, applySearchAndFilter]);

  const requests = useMemo(() => data?.content ?? [], [data?.content]);
  const totalPages = data?.totalPages ?? 1;

  const handleExportExcel = useCallback(async () => {
    try {
      await exportRequestsToExcel(requests);
    } catch (err) {
      console.error("Export failed:", err);
    }
  }, [requests]);

  if (loading && !data) {
    return (
      <div className="space-y-4 animate-fade-in">
        <div className="flex flex-wrap gap-2">
          <div className="h-9 w-20 animate-pulse rounded-md bg-muted" />
          <div className="h-9 w-20 animate-pulse rounded-md bg-muted" />
          <div className="h-9 w-48 animate-pulse rounded-md bg-muted" />
          <div className="h-9 w-32 animate-pulse rounded-md bg-muted" />
          <div className="h-9 w-32 animate-pulse rounded-md bg-muted" />
        </div>
        <div className="rounded-md border bg-card">
          <div className="space-y-3 p-4">
            {[1, 2, 3, 4, 5, 6, 7, 8].map((i) => (
              <div key={i} className="flex gap-4">
                <div className="h-5 flex-1 animate-pulse rounded bg-muted" />
                <div className="h-5 w-24 animate-pulse rounded bg-muted" />
                <div className="h-5 w-32 animate-pulse rounded bg-muted" />
                <div className="h-5 w-20 animate-pulse rounded bg-muted" />
                <div className="h-8 w-16 animate-pulse rounded bg-muted" />
              </div>
            ))}
          </div>
        </div>
      </div>
    );
  }

  if (error && !data) {
    return (
      <div className="rounded-md border border-muted bg-muted/30 px-4 py-8 text-center space-y-3">
        <p className="text-sm text-muted-foreground">{t("requests.loadError") || "Không tải được danh sách. Vui lòng thử lại."}</p>
        <Button size="sm" variant="outline" onClick={reload}>
          {t("requests.tryAgain")}
        </Button>
      </div>
    );
  }

  return (
    <div className="relative">
      {loading && data && (
        <div className="absolute inset-0 z-10 flex items-start justify-center rounded-md bg-background/60 pt-8" aria-hidden>
          <div className="h-8 w-8 animate-spin rounded-full border-2 border-primary border-t-transparent" />
        </div>
      )}
      <RequestListView
        t={t}
        mode={mode}
        searchRef={searchRef}
        statusFilter={statusFilter}
        typeFilter={typeFilter}
        requestTypes={requestTypes}
        createdFrom={createdFrom}
        createdTo={createdTo}
        approvedFrom={approvedFrom}
        approvedTo={approvedTo}
        sortBy={sortBy}
        onSortChange={changeSort}
        onStatusFilterChange={setStatusFilter}
        onTypeFilterChange={setTypeFilter}
        onCreatedFromChange={(v) => { setCreatedFrom(v); setPage(0); }}
        onCreatedToChange={(v) => { setCreatedTo(v); setPage(0); }}
        onApprovedFromChange={(v) => { setApprovedFrom(v); setPage(0); }}
        onApprovedToChange={(v) => { setApprovedTo(v); setPage(0); }}
        onSearch={() => applySearchAndFilter(searchRef.current?.value?.trim() ?? "")}
        onModeChange={changeMode}
        requests={requests}
        page={page}
        pageSize={pageSize}
        totalPages={totalPages}
        onPageChange={changePage}
        onCreateRequest={() => router.push("/requests/new")}
        onOpenRequest={(id) => router.push(`/requests/${id}`)}
        onExportExcel={handleExportExcel}
      />
    </div>
  );
}

