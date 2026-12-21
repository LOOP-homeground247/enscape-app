import type { AuthSuccess, AuthUser } from "@/lib/auth/types";
import { ApiRequestError, apiFetch, parseApiError } from "@/lib/api/client";
import {
  clearToken,
  readToken,
  readUserId,
  saveSession,
  saveUserId,
} from "@/lib/api/session";

export { clearToken, readToken, readUserId, saveSession };
export { ApiRequestError as AuthRequestError };

async function postAuth(path: string, body: Record<string, string>) {
  const response = await fetch(path, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    credentials: "include",
    body: JSON.stringify(body),
  });
  if (!response.ok) {
    await parseApiError(response);
  }
  const result = (await response.json()) as AuthSuccess;
  saveSession(result.token, result.user.id);
  return result;
}

export async function listDepartments() {
  const response = await fetch("/api/departments", { credentials: "include" });
  if (!response.ok) {
    await parseApiError(response);
  }
  const body = (await response.json()) as { items: { id: string; name: string }[] };
  return body.items;
}

export async function signup(input: {
  department: string;
  name: string;
  username: string;
  password: string;
}) {
  return postAuth("/api/auth/signup", input);
}

export async function login(input: { username: string; password: string }) {
  return postAuth("/api/auth/login", input);
}

export async function logout() {
  clearToken();
  try {
    await fetch("/api/auth/logout", {
      method: "POST",
      credentials: "include",
    });
  } catch {
    // 화면은 로그인으로 보내고, 쿠키 삭제는 다음 요청에서 다시 시도합니다.
  }
}

async function readMe(): Promise<AuthUser> {
  const response = await apiFetch("/api/me");
  const user = (await response.json()) as AuthUser;
  saveUserId(user.id);
  return user;
}

export async function fetchMe(): Promise<AuthUser> {
  try {
    return await readMe();
  } catch (error) {
    if (!(error instanceof ApiRequestError) || error.status !== 401) {
      throw error;
    }
    if (readToken()) {
      clearToken();
      try {
        return await readMe();
      } catch (retryError) {
        if (retryError instanceof ApiRequestError && retryError.status === 401) {
          clearToken();
        }
        throw retryError;
      }
    }
    clearToken();
    throw error;
  }
}
