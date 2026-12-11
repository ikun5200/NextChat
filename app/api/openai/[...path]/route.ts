import { cookies } from "next/headers";
import { NextRequest, NextResponse } from "next/server";
import { SESSION_COOKIE, verifySessionToken } from "@/app/lib/auth";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const fetchCache = "force-no-store";

const UPSTREAM_BASE = (
  process.env.OPENAI_BASE_URL ||
  process.env.BASE_URL ||
  "https://api.openai.com"
).replace(/\/+$/, "");

const UPSTREAM_API_KEY = process.env.OPENAI_API_KEY || "";

const REQUEST_HEADER_BLOCKLIST = new Set([
  "host",
  "cookie",
  "authorization",
  "content-length",
  "accept-encoding",
  "connection",
  "keep-alive",
  "proxy-authorization",
  "transfer-encoding",
  "upgrade",
]);

const RESPONSE_HEADER_BLOCKLIST = new Set([
  "content-encoding",
  "content-length",
  "transfer-encoding",
  "connection",
  "keep-alive",
]);

async function isAuthorized() {
  const token = cookies().get(SESSION_COOKIE)?.value;
  return verifySessionToken(token);
}

async function proxy(
  request: NextRequest,
  context: { params: { path: string[] } },
) {
  if (!(await isAuthorized())) {
    return NextResponse.json(
      { error: { message: "Unauthorized" } },
      { status: 401 },
    );
  }

  const path = (context.params.path || []).join("/");
  if (!path.startsWith("v1/") || path.includes("..")) {
    return NextResponse.json(
      { error: { message: "Invalid API path" } },
      { status: 400 },
    );
  }

  if (!UPSTREAM_API_KEY) {
    return NextResponse.json(
      {
        error: {
          message:
            "服务端未配置 OPENAI_API_KEY，无法访问上游模型服务。",
        },
      },
      { status: 500 },
    );
  }

  const target = new URL(`${UPSTREAM_BASE}/${path}`);
  request.nextUrl.searchParams.forEach((value, key) => {
    target.searchParams.append(key, value);
  });

  const headers = new Headers();
  request.headers.forEach((value, key) => {
    if (!REQUEST_HEADER_BLOCKLIST.has(key.toLowerCase())) {
      headers.set(key, value);
    }
  });
  headers.set("Authorization", `Bearer ${UPSTREAM_API_KEY}`);
  headers.set("Accept-Encoding", "identity");

  let body: ArrayBuffer | undefined;
  if (request.method !== "GET" && request.method !== "HEAD") {
    body = await request.arrayBuffer();
  }

  let upstream: Response;
  try {
    upstream = await fetch(target, {
      method: request.method,
      headers,
      body,
      redirect: "manual",
      cache: "no-store",
    });
  } catch (error) {
    console.error("[OpenAI Proxy] upstream request failed", error);
    return NextResponse.json(
      { error: { message: "上游模型服务请求失败" } },
      { status: 502 },
    );
  }

  const responseHeaders = new Headers();
  upstream.headers.forEach((value, key) => {
    if (!RESPONSE_HEADER_BLOCKLIST.has(key.toLowerCase())) {
      responseHeaders.set(key, value);
    }
  });
  responseHeaders.set("Cache-Control", "no-cache, no-transform");
  responseHeaders.set("X-Accel-Buffering", "no");

  return new Response(upstream.body, {
    status: upstream.status,
    statusText: upstream.statusText,
    headers: responseHeaders,
  });
}

export async function GET(
  request: NextRequest,
  context: { params: { path: string[] } },
) {
  return proxy(request, context);
}

export async function POST(
  request: NextRequest,
  context: { params: { path: string[] } },
) {
  return proxy(request, context);
}

export async function PUT(
  request: NextRequest,
  context: { params: { path: string[] } },
) {
  return proxy(request, context);
}

export async function PATCH(
  request: NextRequest,
  context: { params: { path: string[] } },
) {
  return proxy(request, context);
}

export async function DELETE(
  request: NextRequest,
  context: { params: { path: string[] } },
) {
  return proxy(request, context);
}
