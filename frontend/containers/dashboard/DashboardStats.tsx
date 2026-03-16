"use client";

import React, { useEffect, useMemo, useState } from "react";
import {
  getRequestStats,
  getRequestStatsByRange,
  type RequestStats,
  type RequestStatsByRange,
} from "@/lib/api/requests";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { useLocale } from "@/components/providers/LocaleProvider";

export const DashboardStats = React.memo(function DashboardStats() {
  const { t } = useLocale();
  const [stats, setStats] = useState<RequestStats | null>(null);
  const [byRange, setByRange] = useState<RequestStatsByRange | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchStats = () => {
    setLoading(true);
    setError(null);
    Promise.all([getRequestStats(), getRequestStatsByRange()])
      .then(([s, r]) => {
        setStats(s);
        setByRange(r);
      })
      .catch(() => {
        setError(t("dashboard.statsError"));
        setStats(null);
        setByRange(null);
      })
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    queueMicrotask(() => fetchStats());
  }, []);

  const chart = useMemo(() => {
    if (!stats) return null;
    const total = stats.pending + stats.approved + stats.rejected || 1;
    const pct = (value: number) =>
      `${Math.round((value / total) * 100) || 0}%`;
    return {
      pendingWidth: pct(stats.pending),
      approvedWidth: pct(stats.approved),
      rejectedWidth: pct(stats.rejected),
    };
  }, [stats]);

  const rangeChart = useMemo(() => {
    if (!byRange) return null;
    const values = [
      byRange.today ?? 0,
      byRange.last3Days ?? 0,
      byRange.last7Days ?? 0,
      byRange.last30Days ?? 0,
    ];
    const max = Math.max(...values, 1);
    return {
      labels: ["today", "last3Days", "last7Days", "last30Days"] as const,
      values,
      max,
      heightPct: (value: number) =>
        `${Math.round(((value || 0) / max) * 100) || 0}%`,
    };
  }, [byRange]);

  if (loading) {
    return (
      <div className="grid gap-4 md:grid-cols-2">
        <Card>
          <CardHeader className="pb-2">
            <div className="h-4 w-32 animate-pulse rounded bg-muted" />
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex items-end gap-4">
              {[1, 2, 3].map((i) => (
                <div key={i} className="flex-1 space-y-1">
                  <div className="h-4 w-16 animate-pulse rounded bg-muted" />
                  <div className="h-2 w-full animate-pulse rounded-full bg-muted" />
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <div className="h-4 w-40 animate-pulse rounded bg-muted" />
          </CardHeader>
          <CardContent>
            <div className="flex h-40 items-end justify-between gap-4">
              {[1, 2, 3, 4].map((i) => (
                <div key={i} className="flex flex-1 flex-col items-center gap-1">
                  <div className="h-full w-3/4 animate-pulse rounded-t-md bg-muted" />
                  <div className="h-4 w-12 animate-pulse rounded bg-muted" />
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  if (error) {
    return (
      <Card>
        <CardContent className="flex flex-col items-center justify-center gap-2 py-8">
          <p className="text-sm text-muted-foreground">{t("dashboard.statsError") || error}</p>
          <Button size="sm" variant="outline" onClick={fetchStats}>
            {t("common.refresh") || "Refresh"}
          </Button>
        </CardContent>
      </Card>
    );
  }

  if (!stats || !chart) return null;

  return (
    <div className="grid gap-4 md:grid-cols-2">
      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="text-sm font-medium text-muted-foreground">
            {t("chart.requestOverview")}
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex items-end gap-4">
            <div className="flex-1 space-y-1">
              <div className="flex items-center justify-between text-xs">
                <span className="text-muted-foreground">{t("chart.pending")}</span>
                <span className="font-medium">{stats.pending}</span>
              </div>
              <div className="h-2 w-full rounded-full bg-muted">
                <div
                  className="h-2 rounded-full bg-amber-500"
                  style={{ width: chart.pendingWidth }}
                />
              </div>
            </div>
            <div className="flex-1 space-y-1">
              <div className="flex items-center justify-between text-xs">
                <span className="text-muted-foreground">{t("chart.approved")}</span>
                <span className="font-medium">{stats.approved}</span>
              </div>
              <div className="h-2 w-full rounded-full bg-muted">
                <div
                  className="h-2 rounded-full bg-emerald-500"
                  style={{ width: chart.approvedWidth }}
                />
              </div>
            </div>
            <div className="flex-1 space-y-1">
              <div className="flex items-center justify-between text-xs">
                <span className="text-muted-foreground">{t("chart.rejected")}</span>
                <span className="font-medium">{stats.rejected}</span>
              </div>
              <div className="h-2 w-full rounded-full bg-muted">
                <div
                  className="h-2 rounded-full bg-rose-500"
                  style={{ width: chart.rejectedWidth }}
                />
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      {byRange && rangeChart && (
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">
              {t("chart.pendingByPeriod")}
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div
              className="flex items-end justify-between gap-3 px-1"
              style={{ height: 180 }}
              aria-label={t("chart.pendingByPeriod")}
            >
              {rangeChart.labels.map((key, i) => {
                const value = rangeChart.values[i];
                const heightPct = rangeChart.heightPct(value);
                const label =
                  key === "today"
                    ? t("chart.today")
                    : key === "last3Days"
                      ? t("chart.last3Days")
                      : key === "last7Days"
                        ? t("chart.last7Days")
                        : t("chart.last30Days");
                return (
                  <div
                    key={key}
                    className="flex flex-1 flex-col items-center gap-2"
                  >
                    <span className="text-xs font-medium text-foreground tabular-nums">
                      {value}
                    </span>
                    <div className="flex h-32 w-full max-w-[72px] items-end justify-center rounded-t border border-border bg-muted/50">
                      <div
                        className="w-3/4 min-w-[8px] rounded-t bg-amber-500 transition-[height]"
                        style={{
                          height: heightPct,
                          minHeight: value === 0 ? 2 : undefined,
                        }}
                      />
                    </div>
                    <span className="text-center text-xs text-muted-foreground">
                      {label}
                    </span>
                  </div>
                );
              })}
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
});
