"use client";

import { useEffect } from "react";

interface UseRealtimeOptions {
  enabled?: boolean;
  onMessage?: (data: unknown) => void;
}

export function useRealtime({
  enabled = false,
  onMessage,
}: UseRealtimeOptions) {
  useEffect(() => {
    if (!enabled) return;

    const wsUrl = (() => {
      if (process.env.NEXT_PUBLIC_WS_URL) return process.env.NEXT_PUBLIC_WS_URL;
      if (typeof window === "undefined") return "";
      const backend =
        process.env.NEXT_PUBLIC_BACKEND_URL ?? process.env.NEXT_PUBLIC_API_URL ?? "";
      if (backend) {
        const base = backend.replace(/^http/, "ws").replace(/\/$/, "");
        return base + (base.endsWith("/ws") ? "" : "/ws");
      }
      return `${window.location.protocol === "https:" ? "wss" : "ws"}://${window.location.host}/ws`;
    })();

    let socket: WebSocket | null = null;

    try {
      if (!wsUrl) return;
      socket = new WebSocket(wsUrl);

      socket.onmessage = (event) => {
        if (!onMessage) return;
        try {
          const data = JSON.parse(event.data);
          onMessage(data);
        } catch {
          onMessage(event.data);
        }
      };
    } catch (err) {
      console.error("WebSocket error", err);
    }

    return () => {
      if (socket && socket.readyState === WebSocket.OPEN) {
        socket.close();
      }
    };
  }, [enabled, onMessage]);
}

