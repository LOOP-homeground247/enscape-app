export const AUTH_COOKIE = "yeongsujjak_token";
export const TOKEN_TTL_SECONDS = 60 * 60 * 24 * 7;
export const DEFAULT_ROLE = "일반 사원";

export type AuthUser = {
  id: string;
  username: string;
  name: string;
  role: string;
  department: string;
};

export type StoredUser = AuthUser & {
  passwordHash: string;
  createdAt: string;
};

export type AuthTokenPayload = {
  sub: string;
  username: string;
  name: string;
  department: string;
  role: string;
  iat: number;
  exp: number;
};

export type AuthSuccess = {
  token: string;
  tokenType: "Bearer";
  expiresIn: number;
  user: AuthUser;
};

export type ApiErrorCode =
  | "VALIDATION_ERROR"
  | "UNAUTHORIZED"
  | "CONFLICT"
  | "NOT_FOUND";
