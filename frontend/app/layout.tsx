import type { Metadata } from "next";
import "./globals.css";
import { AuthProvider } from "@/components/providers/AuthProvider";
import { LocaleProvider } from "@/components/providers/LocaleProvider";
import { Toaster } from "@/components/ui/toaster";
import { CanvasBackground } from "@/components/CanvasBackground";
import { DocumentTitle } from "@/components/DocumentTitle";
import { JsonLd } from "@/components/JsonLd";

const appName = "Approval Management System";
const appDesc =
  "Request approval workflow for teams. Create and track leave, overtime, expense and other requests with configurable approval steps.";
const baseUrl =
  typeof process.env.NEXT_PUBLIC_APP_URL === "string" && process.env.NEXT_PUBLIC_APP_URL
    ? process.env.NEXT_PUBLIC_APP_URL.replace(/\/$/, "")
    : undefined;

export const metadata: Metadata = {
  metadataBase: baseUrl ? new URL(baseUrl) : undefined,
  title: {
    default: appName,
    template: `%s | ${appName}`,
  },
  description: appDesc,
  keywords: [
    "approval",
    "workflow",
    "request",
    "leave",
    "overtime",
    "expense",
    "phê duyệt",
    "quy trình",
    "yêu cầu",
  ],
  authors: [{ name: "Approval System" }],
  creator: "Approval Management System",
  openGraph: {
    type: "website",
    title: appName,
    description: appDesc,
    siteName: appName,
    ...(baseUrl && { url: baseUrl }),
    locale: "en",
  },
  twitter: {
    card: "summary_large_image",
    title: appName,
    description: appDesc,
  },
  robots: {
    index: true,
    follow: true,
    googleBot: { index: true, follow: true },
  },
  ...(baseUrl && {
    alternates: { canonical: baseUrl },
  }),
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className="antialiased">
        <JsonLd />
        <CanvasBackground />
        <LocaleProvider>
          <DocumentTitle />
          <AuthProvider>
            {children}
            <Toaster />
          </AuthProvider>
        </LocaleProvider>
      </body>
    </html>
  );
}
