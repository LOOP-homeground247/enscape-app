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
  await fetch("/api/auth/logout", {
    method: "POST",
    credentials: "include",
  });
}

export async function fetchMe(): Promise<AuthUser> {
  try {
    const response = await apiFetch("/api/me");
    const user = (await response.json()) as AuthUser;
    saveUserId(user.id);
    return user;
  } catch (error) {
    if (error instanceof ApiRequestError && error.status === 401) {
      clearToken();
    }
    throw error;
  }
}
