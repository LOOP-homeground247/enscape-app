import { issueAuthResponse, jsonError, readJson } from "@/lib/auth/http";
import { createUser } from "@/lib/auth/users";
import { validateSignup } from "@/lib/auth/validate";

export async function POST(request: Request) {
  const body = await readJson(request);
  if (!body) {
    return jsonError("VALIDATION_ERROR", "요청 본문을 읽을 수 없습니다.", 400);
  }

  const parsed = validateSignup(body);
  if ("error" in parsed) {
    return jsonError("VALIDATION_ERROR", parsed.error, 400);
  }

  const created = await createUser(parsed);
  if ("error" in created) {
    return jsonError("CONFLICT", "이미 사용 중인 아이디입니다.", 409);
  }

  return issueAuthResponse(created.user, 201);
}
