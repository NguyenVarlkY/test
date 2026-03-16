"use client";

import { useCallback } from "react";
import { Button } from "@/components/ui/button";
import { useLocale } from "@/components/providers/LocaleProvider";
import "intro.js/minified/introjs.min.css";

const TOUR_KEYS = [
  { element: "[data-tour='sidebar']", titleKey: "guide.step1Title", introKey: "guide.step1Intro" },
  { element: "[data-tour='nav-overview']", titleKey: "guide.step2Title", introKey: "guide.step2Intro" },
  { element: "[data-tour='nav-requests']", titleKey: "guide.step3Title", introKey: "guide.step3Intro" },
  { element: "[data-tour='nav-approvals']", titleKey: "guide.step4Title", introKey: "guide.step4Intro" },
  { element: "[data-tour='nav-docs']", titleKey: "guide.step5Title", introKey: "guide.step5Intro" },
  { element: "[data-tour='nav-profile']", titleKey: "guide.step6Title", introKey: "guide.step6Intro" },
  { element: "[data-tour='nav-workflows']", titleKey: "guide.step7aTitle", introKey: "guide.step7aIntro" },
  { element: "[data-tour='nav-admin']", titleKey: "guide.step7Title", introKey: "guide.step7Intro" },
  { element: "[data-tour='guide-btn']", titleKey: "guide.step8Title", introKey: "guide.step8Intro" },
  { element: "[data-tour='main']", titleKey: "guide.step9Title", introKey: "guide.step9Intro" },
  { element: "[data-tour='chatbot']", titleKey: "guide.step10Title", introKey: "guide.step10Intro" },
];

export function GuideTour({ isAdmin = false, compact = false }: { isAdmin?: boolean; compact?: boolean }) {
  const { t } = useLocale();
  const startTour = useCallback(() => {
    if (typeof window === "undefined") return;
    const baseSteps = isAdmin ? TOUR_KEYS : TOUR_KEYS.filter((s) => !s.element?.includes("nav-admin") && !s.element?.includes("nav-workflows"));
    const steps = baseSteps.map((s) => ({ element: s.element, title: t(s.titleKey), intro: t(s.introKey) }));
    import("intro.js")
      .then((mod) => {
        const intro = mod.default;
        if (!intro) return;
        intro()
          .setOptions({
            steps,
            exitOnOverlayClick: true,
            showStepNumbers: true,
            nextLabel: t("guide.nextLabel"),
            prevLabel: t("guide.prevLabel"),
            doneLabel: t("guide.doneLabel"),
            skipLabel: t("guide.skipLabel"),
          })
          .start();
      })
      .catch(() => {
        window.alert(t("guide.fallbackAlert"));
      });
  }, [t, isAdmin]);

  return (
    <Button
      type="button"
      variant="outline"
      size="sm"
      className={`transition-hover hover:scale-[1.02] active:scale-[0.98] ${compact ? "w-10 p-0" : "w-full"}`}
      onClick={startTour}
      data-tour="guide-btn"
      title={t("nav.guide")}
    >
      {compact ? "📖" : t("nav.guide")}
    </Button>
  );
}
