import { NextResponse } from "next/server";
import {
  SESSION_COOKIE,
  SESSION_MAX_AGE,
  createSessionToken,
  isAccessPasswordConfigured,
  shouldUseSecureCookie,
  verifyAccessPassword,
} from "@/app/lib/auth";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  if (!isAccessPasswordConfigured()) {
    return NextResponse.json(
      {
        error: {
          message:
            "服务端未配置访问密码，请设置 CODE 或 PAGE_PASSWORD 环境变量。",
        },
      },
      { status: 503 },
    );
  }

  let password = "";
  try {
    const body = await request.json();
    password = typeof body?.password === "string" ? body.password : "";
  } catch {
    return NextResponse.json(
      { error: { message: "请求格式错误" } },
      { status: 400 },
    );
  }

  if (!password || !(await verifyAccessPassword(password))) {
    // Slow down brute-force attempts a little without adding a dependency.
    await new Promise((resolve) => setTimeout(resolve, 350));
    return NextResponse.json(
      { error: { message: "密码错误，请重试" } },
      { status: 401 },
    );
  }

  const token = await createSessionToken();
  const response = NextResponse.json({ ok: true });
  response.cookies.set(SESSION_COOKIE, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: shouldUseSecureCookie(
      request.url,
      request.headers.get("x-forwarded-proto"),
    ),
    path: "/",
    maxAge: SESSION_MAX_AGE,
  });
  return response;
}
