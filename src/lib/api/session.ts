const TOKEN_KEY = "yeongsujjak.token.v1";
const USER_KEY = "yeongsujjak.user.v1";

export function readToken() {
  if (typeof window === "undefined") {
    return null;
  }
  return window.localStorage.getItem(TOKEN_KEY);
}

export function readUserId() {
  if (typeof window === "undefined") {
    return null;
  }
  return window.localStorage.getItem(USER_KEY);
}

export function saveSession(token: string, userId: string) {
  window.localStorage.setItem(TOKEN_KEY, token);
  window.localStorage.setItem(USER_KEY, userId);
}

export function clearToken() {
  window.localStorage.removeItem(TOKEN_KEY);
  window.localStorage.removeItem(USER_KEY);
}

export function saveUserId(userId: string) {
  window.localStorage.setItem(USER_KEY, userId);
}
