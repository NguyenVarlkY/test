"use client";

import { useEffect, useMemo, useState } from "react";
import { Badge } from "@/components/ui/badge";
import { useLocale } from "@/components/providers/LocaleProvider";

type NetQuality = "offline" | "poor" | "fair" | "good";

function getQuality(): { quality: NetQuality; label: string } {
  if (typeof navigator === "undefined") return { quality: "fair", label: "Network" };
  const online = navigator.onLine;
  if (!online) return { quality: "offline", label: "Offline" };

  type NavWithConn = Navigator & {
    connection?: { effectiveType?: string; downlink?: number; rtt?: number };
    mozConnection?: NavWithConn["connection"];
    webkitConnection?: NavWithConn["connection"];
  };
  const nav = navigator as NavWithConn;
  const c = nav.connection || nav.mozConnection || nav.webkitConnection;
  const effectiveType: string | undefined = c?.effectiveType;
  const downlink: number | undefined = typeof c?.downlink === "number" ? c.downlink : undefined;
  const rtt: number | undefined = typeof c?.rtt === "number" ? c.rtt : undefined;

  // Heuristic only: browsers expose limited info; treat it as a hint.
  let quality: NetQuality = "fair";
  if (effectiveType === "4g") quality = "good";
  else if (effectiveType === "3g") quality = "fair";
  else if (effectiveType === "2g" || effectiveType === "slow-2g") quality = "poor";

  if (downlink != null && downlink < 1) quality = "poor";
  if (rtt != null && rtt > 600) quality = "poor";

  const label = effectiveType
    ? `${effectiveType}${downlink != null ? ` • ${downlink.toFixed(1)}Mbps` : ""}${rtt != null ? ` • ${rtt}ms` : ""}`
    : "Online";

  return { quality, label };
}

export function NetworkIndicator({ compact }: { compact?: boolean }) {
  const { t } = useLocale();
  const [state, setState] = useState(() => getQuality());

  useEffect(() => {
    type NavWithConn = Navigator & {
      connection?: { addEventListener?: (t: string, fn: () => void) => void; removeEventListener?: (t: string, fn: () => void) => void };
      mozConnection?: NavWithConn["connection"];
      webkitConnection?: NavWithConn["connection"];
    };
    const nav = navigator as NavWithConn;
    const c = nav.connection || nav.mozConnection || nav.webkitConnection;
    const onChange = () => setState(getQuality());

    window.addEventListener("online", onChange);
    window.addEventListener("offline", onChange);
    c?.addEventListener?.("change", onChange);

    return () => {
      window.removeEventListener("online", onChange);
      window.removeEventListener("offline", onChange);
      c?.removeEventListener?.("change", onChange);
    };
  }, []);

  const variant = useMemo(() => {
    switch (state.quality) {
      case "good":
        return "default";
      case "fair":
        return "secondary";
      case "poor":
        return "destructive";
      case "offline":
        return "destructive";
    }
  }, [state.quality]);

  if (compact) {
    return (
      <Badge variant={variant as "default" | "secondary" | "destructive" | "outline"} className="px-2 py-0 text-[11px] leading-5">
        NET
      </Badge>
    );
  }

  return (
    <div className="flex items-center justify-between gap-2 rounded-md border px-3 py-2">
      <div className="min-w-0">
        <p className="text-xs font-medium">{t("net.title") || "Network"}</p>
        <p className="truncate text-[11px] text-muted-foreground">{state.label}</p>
      </div>
      <Badge variant={variant as "default" | "secondary" | "destructive" | "outline"} className="shrink-0 px-2 py-0 text-[11px] leading-5">
        {t(`net.${state.quality}`) || state.quality}
      </Badge>
    </div>
  );
}

