import { validateAmounts, type AmountCheckInput } from "@/lib/receipt/amounts";
import { readBearerToken, verifyAuthToken } from "@/lib/auth/jwt";
import { AUTH_COOKIE } from "@/lib/auth/types";

function readCookie(header: string | null, name: string) {
  if (!header) {
    return null;
  }
  for (const part of header.split(";")) {
    const [key, ...rest] = part.trim().split("=");
    if (key === name) {
      return decodeURIComponent(rest.join("="));
    }
  }
  return null;
}

function errorResponse(status: number, code: string, message: string) {
  return Response.json({ error: { code, message } }, { status });
}

export async function POST(request: Request) {
  const token =
    readBearerToken(request.headers.get("authorization")) ??
    readCookie(request.headers.get("cookie"), AUTH_COOKIE);
  const payload = token ? await verifyAuthToken(token) : null;
  if (!payload) {
    return errorResponse(401, "UNAUTHORIZED", "로그인이 필요합니다.");
  }

  let body: AmountCheckInput;
  try {
    body = (await request.json()) as AmountCheckInput;
  } catch {
    return errorResponse(400, "VALIDATION_ERROR", "요청 본문을 읽을 수 없습니다.");
  }

  if (!body || typeof body !== "object") {
    return errorResponse(400, "VALIDATION_ERROR", "요청 본문을 읽을 수 없습니다.");
  }

  return Response.json(
    validateAmounts({
      currency: body.currency || "KRW",
      tax: body.tax || "unknown",
      compositionComplete: Boolean(body.compositionComplete),
      samePaymentScope: body.samePaymentScope !== false,
      values: body.values ?? {},
      states: body.states ?? {},
      fieldChecks: body.fieldChecks ?? {},
    }),
  );
}
