import type { AuthTokenPayload, AuthUser } from "@/lib/auth/types";
import { TOKEN_TTL_SECONDS } from "@/lib/auth/types";

const encoder = new TextEncoder();

function jwtSecret() {
  return process.env.JWT_SECRET || "yeongsujjak-local-dev-secret";
}

function toBase64Url(bytes: Uint8Array) {
  let binary = "";
  for (const byte of bytes) {
    binary += String.fromCharCode(byte);
  }
  return btoa(binary).replaceAll("+", "-").replaceAll("/", "_").replaceAll("=", "");
}

function fromBase64Url(value: string) {
  const padded = value.replaceAll("-", "+").replaceAll("_", "/");
  const pad = padded.length % 4 === 0 ? "" : "=".repeat(4 - (padded.length % 4));
  const binary = atob(padded + pad);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i += 1) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

async function hmacKey() {
  return crypto.subtle.importKey(
    "raw",
    encoder.encode(jwtSecret()),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign", "verify"],
  );
}

async function signPart(data: string) {
  const signature = await crypto.subtle.sign("HMAC", await hmacKey(), encoder.encode(data));
  return toBase64Url(new Uint8Array(signature));
}

export async function signAuthToken(user: AuthUser) {
  const now = Math.floor(Date.now() / 1000);
  const header = toBase64Url(encoder.encode(JSON.stringify({ alg: "HS256", typ: "JWT" })));
  const payload: AuthTokenPayload = {
    sub: user.id,
    username: user.username,
    name: user.name,
    department: user.department,
    role: user.role,
    iat: now,
    exp: now + TOKEN_TTL_SECONDS,
  };
  const body = toBase64Url(encoder.encode(JSON.stringify(payload)));
  const unsigned = `${header}.${body}`;
  return `${unsigned}.${await signPart(unsigned)}`;
}

export async function verifyAuthToken(token: string): Promise<AuthTokenPayload | null> {
  const parts = token.split(".");
  if (parts.length !== 3) {
    return null;
  }
  const [header, body, signature] = parts;
  const expected = await signPart(`${header}.${body}`);
  if (expected.length !== signature.length) {
    return null;
  }
  let mismatch = 0;
  for (let i = 0; i < expected.length; i += 1) {
    mismatch |= expected.charCodeAt(i) ^ signature.charCodeAt(i);
  }
  if (mismatch !== 0) {
    return null;
  }
  try {
    const payload = JSON.parse(new TextDecoder().decode(fromBase64Url(body))) as AuthTokenPayload;
    if (!payload.sub || !payload.username || payload.exp * 1000 <= Date.now()) {
      return null;
    }
    return payload;
  } catch {
    return null;
  }
}

export function readBearerToken(header: string | null) {
  if (!header) {
    return null;
  }
  const [scheme, token] = header.split(" ");
  if (scheme !== "Bearer" || !token) {
    return null;
  }
  return token;
}
