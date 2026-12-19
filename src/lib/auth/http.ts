import { cookies } from "next/headers";
import { AUTH_COOKIE, TOKEN_TTL_SECONDS, type ApiErrorCode, type AuthSuccess, type AuthUser } from "@/lib/auth/types";
import { readBearerToken, signAuthToken, verifyAuthToken } from "@/lib/auth/jwt";
import { findUserById } from "@/lib/auth/users";

export function jsonError(code: ApiErrorCode, message: string, status: number) {
  return Response.json({ error: { code, message } }, { status });
}

export function cookieOptions() {
  return {
    httpOnly: true,
    sameSite: "lax" as const,
    path: "/",
    maxAge: TOKEN_TTL_SECONDS,
    secure: process.env.NODE_ENV === "production",
  };
}

export async function issueAuthResponse(user: AuthUser, status = 200) {
  const token = await signAuthToken(user);
  const cookieStore = await cookies();
  cookieStore.set(AUTH_COOKIE, token, cookieOptions());
  const body: AuthSuccess = {
    token,
    tokenType: "Bearer",
    expiresIn: TOKEN_TTL_SECONDS,
    user,
  };
  return Response.json(body, { status });
}

export async function readRequestToken(request: Request) {
  const bearer = readBearerToken(request.headers.get("authorization"));
  if (bearer) {
    return bearer;
  }
  const cookieStore = await cookies();
  return cookieStore.get(AUTH_COOKIE)?.value ?? null;
}

export async function requireUser(request: Request) {
  const token = await readRequestToken(request);
  if (!token) {
    return { error: jsonError("UNAUTHORIZED", "로그인이 필요합니다.", 401) };
  }
  const payload = await verifyAuthToken(token);
  if (!payload) {
    return { error: jsonError("UNAUTHORIZED", "로그인이 필요합니다.", 401) };
  }
  const user = await findUserById(payload.sub);
  if (!user) {
    return { error: jsonError("UNAUTHORIZED", "로그인이 필요합니다.", 401) };
  }
  return { user, token };
}

export async function readJson(request: Request) {
  try {
    return (await request.json()) as Record<string, unknown>;
  } catch {
    return null;
  }
}
