const appName = "Approval Management System";
const appDesc =
  "Request approval workflow for teams. Create and track leave, overtime, expense and other requests with configurable approval steps.";

export function JsonLd() {
  const baseUrl =
    typeof process.env.NEXT_PUBLIC_APP_URL === "string" && process.env.NEXT_PUBLIC_APP_URL
      ? process.env.NEXT_PUBLIC_APP_URL.replace(/\/$/, "")
      : "https://example.com";

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "WebApplication",
    name: appName,
    description: appDesc,
    url: baseUrl,
    applicationCategory: "BusinessApplication",
    operatingSystem: "Any",
  };

  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
    />
  );
}
