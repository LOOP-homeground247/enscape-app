import type { AuthSuccess, AuthUser } from "@/lib/auth/types";

const TOKEN_KEY = "yeongsujjak.token.v1";

type ApiErrorBody = {
  error?: {
    code?: string;
    message?: string;
  };
};

export class AuthRequestError extends Error {
  status: number;
  code: string;

  constructor(status: number, code: string, message: string) {
    super(message);
    this.status = status;
    this.code = code;
  }
}

export function readToken() {
  if (typeof window === "undefined") {
    return null;
  }
  return window.localStorage.getItem(TOKEN_KEY);
}

export function saveToken(token: string) {
  window.localStorage.setItem(TOKEN_KEY, token);
}

export function clearToken() {
  window.localStorage.removeItem(TOKEN_KEY);
}

async function parseError(response: Response) {
  let message = "요청을 처리하지 못했습니다.";
  let code = "REQUEST_FAILED";
  try {
    const body = (await response.json()) as ApiErrorBody;
    if (body.error?.message) {
      message = body.error.message;
    }
    if (body.error?.code) {
      code = body.error.code;
    }
  } catch {
    // keep default message
  }
  throw new AuthRequestError(response.status, code, message);
}

async function postAuth(path: string, body: Record<string, string>) {
  const response = await fetch(path, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  if (!response.ok) {
    await parseError(response);
  }
  const result = (await response.json()) as AuthSuccess;
  saveToken(result.token);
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
  await fetch("/api/auth/logout", { method: "POST" });
}

export async function fetchMe(): Promise<AuthUser> {
  const token = readToken();
  const response = await fetch("/api/me", {
    headers: token ? { Authorization: `Bearer ${token}` } : undefined,
  });
  if (!response.ok) {
    if (response.status === 401) {
      clearToken();
    }
    await parseError(response);
  }
  return (await response.json()) as AuthUser;
}
