"use client";

import { useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
  DialogFooter,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { useLocale } from "@/components/providers/LocaleProvider";
import { reportBug } from "@/lib/api/report";
import { useToast } from "@/hooks/use-toast";

export function ReportBugButton({ compact = false }: { compact?: boolean }) {
  const { t } = useLocale();
  const { toast } = useToast();
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [attachments, setAttachments] = useState<File[]>([]);
  const titleRef = useRef<HTMLInputElement>(null);
  const descriptionRef = useRef<HTMLTextAreaElement>(null);
  const stepsRef = useRef<HTMLTextAreaElement>(null);
  const browserRef = useRef<HTMLInputElement>(null);

  const handleSubmit = async () => {
    const title = titleRef.current?.value?.trim() ?? "";
    if (!title) {
      toast({ title: t("common.error"), description: t("report.titleRequired"), variant: "destructive" });
      return;
    }
    setLoading(true);
    try {
      const rawDescription = descriptionRef.current?.value?.trim() || "";
      const stepsRaw = stepsRef.current?.value ?? "";

      // Auto number each non-empty step line: "1. ...", "2. ...", stripping any existing leading numbers.
      const normalizedSteps =
        stepsRaw
          .split(/\r?\n/)
          .map((line) => line.trim())
          .filter((line) => line.length > 0)
          .map((line, idx) => `${idx + 1}. ${line.replace(/^\d+\.?\s*/, "")}`)
          .join("\n") || undefined;

      // Encode selected files into description so admin can see which files user attached.
      const filesSummary =
        attachments.length > 0
          ? attachments
              .slice(0, 5)
              .map((f, idx) => {
                const sizeKb = Math.round(f.size / 1024);
                return `${idx + 1}. ${f.name} (${sizeKb} KB)`;
              })
              .join("\n")
          : "";

      const descriptionWithFiles =
        filesSummary && rawDescription
          ? `${rawDescription}\n\n[Attachments]\n${filesSummary}`
          : filesSummary
            ? `[Attachments]\n${filesSummary}`
            : rawDescription || undefined;

      const result = await reportBug({
        title,
        description: descriptionWithFiles,
        steps: normalizedSteps,
        browser: browserRef.current?.value?.trim() || undefined,
      });
      if (result.sent) {
        toast({
          title: t("report.successTitle") || "Report sent",
          description: t("report.successDesc") || "Thank you. Admin will review.",
        });
        if (titleRef.current) titleRef.current.value = "";
        if (descriptionRef.current) descriptionRef.current.value = "";
        if (stepsRef.current) stepsRef.current.value = "";
        if (browserRef.current) browserRef.current.value = "";
        setAttachments([]);
        setOpen(false);
      } else {
        toast({
          title: t("report.notSentTitle") || "Đã ghi nhận",
          description: result.message || (t("report.notSentDesc") || "Báo lỗi đã được ghi nhận và ghi vào log server. Admin sẽ xem khi cấu hình mail."),
        });
        if (titleRef.current) titleRef.current.value = "";
        if (descriptionRef.current) descriptionRef.current.value = "";
        if (stepsRef.current) stepsRef.current.value = "";
        if (browserRef.current) browserRef.current.value = "";
        setAttachments([]);
        setOpen(false);
      }
    } catch (err: unknown) {
      const e = err as { code?: string; message?: string; response?: { data?: { message?: string } } };
      const isTimeout = e?.code === "ECONNABORTED" || (typeof e?.message === "string" && e.message.toLowerCase().includes("timeout"));
      const description = isTimeout
        ? (t("report.timeout") ?? "Request timed out. Check your connection and try again.")
        : (e?.response?.data?.message ?? e?.message ?? (t("report.sendFailed") ?? "Could not send report. Check network or try again."));
      toast({
        title: t("report.failedTitle") ?? "Failed",
        description,
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button
          type="button"
          variant="outline"
          size="sm"
          className={compact ? "w-10 p-0" : "w-full"}
          title={t("report.title") || "Report bug"}
        >
          {compact ? "🐛" : (t("report.title") || "Report bug")}
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>{t("report.title") || "Report a bug"}</DialogTitle>
          <DialogDescription className="sr-only">
            {t("report.dialogDescription") || "Submit a bug report to the administrators."}
          </DialogDescription>
        </DialogHeader>
        <div className="space-y-4 py-4">
          <div className="space-y-2">
            <Label>{t("report.titleLabel") || "Title"}</Label>
            <Input
              ref={titleRef}
              placeholder={t("report.titlePlaceholder") || "Brief description of the issue"}
            />
          </div>
          <div className="space-y-2">
            <Label>{t("report.description") || "Description"}</Label>
            <Textarea
              ref={descriptionRef}
              placeholder={t("report.descriptionPlaceholder") || "What happened?"}
              rows={3}
            />
          </div>
          <div className="space-y-2">
            <Label>{t("report.steps") || "Steps to reproduce"}</Label>
            <Textarea
              ref={stepsRef}
              placeholder={t("report.stepsPlaceholder") || "1. Go to... 2. Click... 3. See error"}
              rows={2}
            />
            <p className="text-xs text-muted-foreground">
              {t("report.stepsHint") || "Each line will be auto-numbered as a separate step."}
            </p>
          </div>
          <div className="space-y-2">
            <Label>{t("report.browser") || "Browser / Device"}</Label>
            <Input ref={browserRef} placeholder={t("report.browserPlaceholder")} />
          </div>
          <div className="space-y-2">
            <Label>{t("report.attachments") || "Attachments (images/videos, max 5 files)"}</Label>
            <Input
              type="file"
              multiple
              accept="image/*,video/*"
              onChange={(e) => {
                const files = Array.from(e.target.files ?? []);
                if (files.length === 0) return;
                // Append and cap at 5 files total
                setAttachments((prev) => {
                  const combined = [...prev, ...files];
                  return combined.slice(0, 5);
                });
                e.target.value = "";
              }}
            />
            {attachments.length > 0 && (
              <ul className="space-y-1 text-xs text-muted-foreground">
                {attachments.map((f, idx) => {
                  const isImage = f.type.startsWith("image/");
                  const objectUrl = isImage ? URL.createObjectURL(f) : null;
                  return (
                    <li
                      key={`${f.name}-${idx}`}
                      className="flex items-center justify-between gap-2"
                    >
                      <div className="flex items-center gap-2 min-w-0">
                        {isImage && (
                          <>
                            {/* eslint-disable-next-line @next/next/no-img-element -- object URL preview */}
                            <img
                              src={objectUrl ?? ""}
                              alt={f.name}
                              className="h-8 w-8 rounded object-cover border bg-muted flex-shrink-0"
                              onLoad={() => {
                                if (objectUrl) URL.revokeObjectURL(objectUrl);
                              }}
                            />
                          </>
                        )}
                        <span className="truncate">
                          {idx + 1}. {f.name}
                        </span>
                      </div>
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        className="h-6 w-6 text-xs"
                        onClick={() =>
                          setAttachments((prev) => prev.filter((_, i) => i !== idx))
                        }
                      >
                        ×
                      </Button>
                    </li>
                  );
                })}
              </ul>
            )}
            <p className="text-xs text-muted-foreground">
              {t("report.attachmentsNote") ||
                "Files are not uploaded; they are listed in the report so admin can request them if needed."}
            </p>
          </div>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={() => setOpen(false)} disabled={loading}>
            {t("common.cancel")}
          </Button>
          <Button onClick={handleSubmit} disabled={loading}>
            {loading ? (t("common.saving") || "Sending...") : (t("report.send") || "Send")}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
