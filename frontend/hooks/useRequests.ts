"use client";

import { useCallback, useEffect, useState } from "react";
import type {
  Paginated,
  RequestResponse,
  RequestStatus,
} from "@/lib/api/requests";
import { searchRequests } from "@/lib/api/requests";
import { useLocale } from "@/components/providers/LocaleProvider";

type Mode = "all" | "mine";

/** Sort: newest first, A-Z by title, Z-A by title */
export type RequestSort = "createdAt,desc" | "title,asc" | "title,desc";

interface UseRequestsOptions {
  initialPage?: number;
  initialSize?: number;
  mode?: Mode;
}

export function useRequests(options?: UseRequestsOptions) {
  const { t } = useLocale();
  const [mode, setMode] = useState<Mode>(options?.mode ?? "all");
  const [page, setPage] = useState(options?.initialPage ?? 0);
  const [size, setSize] = useState(options?.initialSize ?? 10);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<RequestStatus | "_all">("_all");
  const [typeFilter, setTypeFilter] = useState<string>("");
  const [createdFrom, setCreatedFrom] = useState("");
  const [createdTo, setCreatedTo] = useState("");
  const [approvedFrom, setApprovedFrom] = useState("");
  const [approvedTo, setApprovedTo] = useState("");
  const [sortBy, setSortBy] = useState<RequestSort>("createdAt,desc");

  const [data, setData] = useState<Paginated<RequestResponse> | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const fetchData = useCallback(
    async (overrides?: { mode?: Mode; page?: number; size?: number; q?: string; status?: RequestStatus | ""; requestType?: string; createdFrom?: string; createdTo?: string; approvedFrom?: string; approvedTo?: string; sort?: RequestSort }) => {
      const m = overrides?.mode ?? mode;
      const p = overrides?.page ?? page;
      const s = overrides?.size ?? size;
      const q = overrides?.q ?? search;
      const st = overrides?.status ?? statusFilter;
      const rt = overrides?.requestType ?? typeFilter;
      const cf = overrides?.createdFrom ?? createdFrom;
      const ct = overrides?.createdTo ?? createdTo;
      const af = overrides?.approvedFrom ?? approvedFrom;
      const at = overrides?.approvedTo ?? approvedTo;
      const sort = overrides?.sort ?? sortBy;
      setLoading(true);
      setError(null);
      try {
        const result = await searchRequests({
          q: q || undefined,
          mine: m === "mine",
          status: st || undefined,
          requestType: rt || undefined,
          createdFrom: cf || undefined,
          createdTo: ct || undefined,
          approvedFrom: af || undefined,
          approvedTo: at || undefined,
          page: p,
          size: s,
          sort,
        });
        setData(result);
        if (overrides?.page !== undefined) setPage(overrides.page);
      } catch (err: unknown) {
        const message =
          (err as { response?: { data?: { message?: string } }; message?: string })?.response?.data?.message ??
          (err as Error)?.message ??
          t("requests.loadListError");
        setError(message);
      } finally {
        setLoading(false);
      }
    },
    [mode, page, size, search, statusFilter, typeFilter, createdFrom, createdTo, approvedFrom, approvedTo, sortBy, t],
  );

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  const changePage = (nextPage: number) => {
    setPage(nextPage);
    fetchData({ page: nextPage });
  };

  const changeSize = (nextSize: number) => {
    setSize(nextSize);
    setPage(0);
    fetchData({ page: 0, size: nextSize });
  };

  const changeMode = (nextMode: Mode) => {
    setMode(nextMode);
    setPage(0);
    fetchData({ mode: nextMode, page: 0 });
  };

  const applySearchAndFilter = useCallback((searchQuery?: string) => {
    if (searchQuery !== undefined) setSearch(searchQuery);
    setPage(0);
    fetchData({ page: 0, ...(searchQuery !== undefined && { q: searchQuery }) });
  }, [fetchData]);

  const changeSort = (nextSort: RequestSort) => {
    setSortBy(nextSort);
    setPage(0);
    fetchData({ sort: nextSort, page: 0 });
  };

  return {
    mode,
    page,
    size,
    search,
    statusFilter,
    typeFilter,
    createdFrom,
    createdTo,
    approvedFrom,
    approvedTo,
    sortBy,
    setSearch,
    setStatusFilter,
    setTypeFilter,
    setCreatedFrom,
    setCreatedTo,
    setApprovedFrom,
    setApprovedTo,
    setPage,
    data,
    loading,
    error,
    reload: () => fetchData(),
    changePage,
    changeSize,
    changeMode,
    applySearchAndFilter,
    changeSort,
  };
}

