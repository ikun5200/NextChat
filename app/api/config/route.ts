import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { SESSION_COOKIE, verifySessionToken } from "@/app/lib/auth";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  const token = cookies().get(SESSION_COOKIE)?.value;
  if (!(await verifySessionToken(token))) {
    return NextResponse.json(
      { error: { message: "Unauthorized" } },
      { status: 401 },
    );
  }

  return NextResponse.json({
    defaultModel:
      process.env.DEFAULT_MODEL ||
      process.env.NEXT_PUBLIC_DEFAULT_MODEL ||
      "cn:deepseek-v4.1-flash",
    appName: "NextChat",
  });
}
