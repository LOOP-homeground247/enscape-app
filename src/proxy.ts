import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { verifyAuthToken } from "@/lib/auth/jwt";
import { AUTH_COOKIE } from "@/lib/auth/types";

const publicPaths = new Set(["/login", "/signup"]);
const backendUrl = process.env.BACKEND_URL || "http://127.0.0.1:8001";

function clearAuthCookie(response: NextResponse) {
  response.cookies.set(AUTH_COOKIE, "", {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    maxAge: 0,
  });
  return response;
}

async function sessionIsActive(token: string) {
  try {
    const response = await fetch(`${backendUrl}/api/me`, {
      headers: { Authorization: `Bearer ${token}` },
      cache: "no-store",
    });
    return response.ok;
  } catch {
    return false;
  }
}

export async function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const token = request.cookies.get(AUTH_COOKIE)?.value;
  const payload = token ? await verifyAuthToken(token) : null;
  const isPublic = publicPaths.has(pathname);
  const active = Boolean(payload && token && (await sessionIsActive(token)));

  if (!active) {
    if (!isPublic) {
      const loginUrl = request.nextUrl.clone();
      loginUrl.pathname = "/login";
      loginUrl.search = "";
      const response = NextResponse.redirect(loginUrl);
      return token ? clearAuthCookie(response) : response;
    }
    const response = NextResponse.next();
    return token ? clearAuthCookie(response) : response;
  }

  if (isPublic) {
    const homeUrl = request.nextUrl.clone();
    homeUrl.pathname = "/";
    homeUrl.search = "";
    return NextResponse.redirect(homeUrl);
  }

  return NextResponse.next();
}

export const config = {
  matcher: ["/((?!api|_next/static|_next/image|icons|manifest.webmanifest|.*\\..*).*)"],
};
