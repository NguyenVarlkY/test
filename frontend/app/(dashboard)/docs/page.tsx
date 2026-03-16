"use client";

import { useEffect, useState } from "react";
import ReactMarkdown from "react-markdown";
import { useLocale } from "@/components/providers/LocaleProvider";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { getDocs, type DocArticle } from "@/lib/api/docs";

const PAGE_TITLES = {
  vi: {
    title: "Tài liệu nghiệp vụ - Hệ thống Approval",
    subtitle: "Hướng dẫn sử dụng phần mềm quản lý phê duyệt yêu cầu. Nội dung do Admin quản lý tại Quản lý → Tài liệu.",
    apiTitle: "Tham chiếu API (Swagger)",
    apiDescription: "Tài liệu OpenAPI/Swagger mô tả toàn bộ REST API của backend.",
    openLabel: "Mở Swagger UI",
    noUrl: "Cấu hình NEXT_PUBLIC_API_URL để xem tài liệu API.",
    loading: "Đang tải...",
    empty: "Chưa có bài viết nào. Admin có thể thêm tại Quản lý → Tài liệu.",
  },
  en: {
    title: "Business Documentation - Approval System",
    subtitle: "User guide for the approval management software. Content is managed by Admin in Admin → Docs.",
    apiTitle: "API Reference (Swagger)",
    apiDescription: "OpenAPI/Swagger documentation for all backend REST APIs.",
    openLabel: "Open Swagger UI",
    noUrl: "Set NEXT_PUBLIC_API_URL to view API documentation.",
    loading: "Loading...",
    empty: "No articles yet. Admin can add them in Admin → Docs.",
  },
} as const;

export default function DocsPage() {
  const { locale } = useLocale();
  const labels = PAGE_TITLES[locale === "vi" ? "vi" : "en"];
  const apiBaseUrl =
    typeof window !== "undefined"
      ? (process.env.NEXT_PUBLIC_API_URL ?? "").replace(/\/$/, "")
      : "";
  const [articles, setArticles] = useState<DocArticle[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    getDocs()
      .then((arr) => {
        if (!cancelled) setArticles(Array.isArray(arr) ? arr : []);
      })
      .catch(() => {
        if (!cancelled) setArticles([]);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => { cancelled = true; };
  }, [locale]);

  return (
    <div className="space-y-6" data-tour="docs-page">
      <div>
        <h1 className="text-xl font-semibold">{labels.title}</h1>
        <p className="text-sm text-muted-foreground">{labels.subtitle}</p>
      </div>

      {loading ? (
        <p className="text-sm text-muted-foreground">{labels.loading}</p>
      ) : articles.length > 0 ? (
        <div className="space-y-4">
          {articles.map((article) => (
            <Card key={article.id} className="border-primary/10">
              <CardHeader className="pb-2">
                <CardTitle className="text-base">{article.title}</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="docs-content text-sm leading-relaxed text-muted-foreground [&_a]:text-primary [&_a]:underline [&_ul]:list-disc [&_ul]:pl-5 [&_ol]:list-decimal [&_ol]:pl-5 [&_pre]:bg-muted [&_pre]:p-2 [&_pre]:rounded [&_code]:bg-muted [&_code]:px-1 [&_code]:rounded">
                  <ReactMarkdown>{article.content || ""}</ReactMarkdown>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      ) : (
        <p className="text-sm text-muted-foreground">{labels.empty}</p>
      )}

      <Card className="border-primary/20 bg-primary/5">
        <CardHeader className="pb-2">
          <CardTitle className="text-base">{labels.apiTitle}</CardTitle>
        </CardHeader>
        <CardContent className="space-y-2">
          <p className="text-sm text-muted-foreground">
            {labels.apiDescription}
          </p>
          {apiBaseUrl ? (
            <Button variant="default" size="sm" asChild>
              <a
                href={`${apiBaseUrl}/docs`}
                target="_blank"
                rel="noopener noreferrer"
              >
                {labels.openLabel}
              </a>
            </Button>
          ) : (
            <p className="text-xs text-muted-foreground">{labels.noUrl}</p>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
