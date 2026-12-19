import { NextResponse } from "next/server";
import { AUTH_COOKIE } from "@/lib/auth/types";

const backendUrl = process.env.BACKEND_URL || "http://127.0.0.1:8001";

export async function POST() {
  try {
    await fetch(`${backendUrl}/api/auth/logout`, {
      method: "POST",
      cache: "no-store",
    });
  } catch {
    // 백엔드가 응답하지 않아도 앱 쿠키는 지웁니다.
  }

  const response = NextResponse.json({ ok: true });
  response.cookies.set(AUTH_COOKIE, "", {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    maxAge: 0,
  });
  return response;
}
