import { NextRequest, NextResponse } from "next/server";

const backendUrl =
  process.env.BACKEND_URL ??
  process.env.NEXT_PUBLIC_BACKEND_URL ??
  "http://localhost:8080";

/**
 * Proxy /api/* to backend and forward request headers (e.g. Authorization).
 * Next.js config rewrites do not forward headers, so without this proxy
 * the backend receives unauthenticated requests and returns 401/403 or 500.
 */
export async function GET(
  request: NextRequest,
  context: { params: Promise<{ path: string[] }> }
) {
  return proxy(request, context, "GET");
}

export async function POST(
  request: NextRequest,
  context: { params: Promise<{ path: string[] }> }
) {
  return proxy(request, context, "POST");
}

export async function PUT(
  request: NextRequest,
  context: { params: Promise<{ path: string[] }> }
) {
  return proxy(request, context, "PUT");
}

export async function PATCH(
  request: NextRequest,
  context: { params: Promise<{ path: string[] }> }
) {
  return proxy(request, context, "PATCH");
}

export async function DELETE(
  request: NextRequest,
  context: { params: Promise<{ path: string[] }> }
) {
  return proxy(request, context, "DELETE");
}

async function proxy(
  request: NextRequest,
  context: { params: Promise<{ path: string[] }> },
  method: string
) {
  const { path } = await context.params;
  const pathStr = path?.length ? path.join("/") : "";
  const url = new URL(`/api/${pathStr}`, backendUrl);
  url.search = request.nextUrl.search;

  const headers = new Headers();
  request.headers.forEach((value, key) => {
    const lower = key.toLowerCase();
    if (
      lower === "authorization" ||
      lower === "content-type" ||
      lower === "accept"
    ) {
      headers.set(key, value);
    }
  });

  let body: string | undefined;
  try {
    body = await request.text();
  } catch {
    body = undefined;
  }

  let res: Response;
  try {
    res = await fetch(url.toString(), {
      method,
      headers,
      body: body && body.length > 0 ? body : undefined,
    });
  } catch {
    return NextResponse.json(
      { success: false, message: "Backend không khả dụng. Vui lòng thử lại sau." },
      { status: 503 }
    );
  }

  const contentType = res.headers.get("content-type") ?? "application/json";
  const isBinary =
    contentType.startsWith("image/") ||
    contentType.includes("octet-stream") ||
    contentType.startsWith("application/pdf");

  const resBody = isBinary ? await res.arrayBuffer() : await res.text();

  return new NextResponse(resBody as BodyInit, {
    status: res.status,
    statusText: res.statusText,
    headers: {
      "Content-Type": contentType,
    },
  });
}
