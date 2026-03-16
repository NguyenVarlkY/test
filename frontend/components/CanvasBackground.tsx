"use client";

import { useEffect, useRef } from "react";

export function CanvasBackground() {
  const ref = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let frameId: number;

    const resize = () => {
      canvas.width = window.innerWidth * window.devicePixelRatio;
      canvas.height = window.innerHeight * window.devicePixelRatio;
    };
    resize();

    const colors = [
      "#f9a8d4",
      "#c4b5fd",
      "#a5b4fc",
      "#f97316",
      "#4ade80",
    ];

    const draw = (t: number) => {
      const w = canvas.width;
      const h = canvas.height;
      ctx.clearRect(0, 0, w, h);

      const time = t / 4000;

      for (let i = 0; i < colors.length; i++) {
        const cx =
          w *
          (0.2 +
            0.6 *
              Math.sin(time + (i * Math.PI) / 3 + i * 0.3) *
              0.5 +
            0.2);
        const cy =
          h *
          (0.2 +
            0.6 *
              Math.cos(time + (i * Math.PI) / 4 + i * 0.5) *
              0.5 +
            0.2);
        const radius = (w + h) * 0.12;

        const gradient = ctx.createRadialGradient(
          cx,
          cy,
          0,
          cx,
          cy,
          radius,
        );
        gradient.addColorStop(0, colors[i] + "cc");
        gradient.addColorStop(1, "#02061700");
        ctx.fillStyle = gradient;
        ctx.beginPath();
        ctx.arc(cx, cy, radius, 0, Math.PI * 2);
        ctx.fill();
      }

      frameId = requestAnimationFrame(draw);
    };

    frameId = requestAnimationFrame(draw);
    window.addEventListener("resize", resize);

    return () => {
      cancelAnimationFrame(frameId);
      window.removeEventListener("resize", resize);
    };
  }, []);

  return (
    <canvas
      ref={ref}
      className="pointer-events-none fixed inset-0 -z-10 opacity-70 mix-blend-screen"
    />
  );
}

