import { issueAuthResponse, jsonError, readJson } from "@/lib/auth/http";
import { verifyPassword } from "@/lib/auth/password";
import { findUserByUsername } from "@/lib/auth/users";
import { validateLogin } from "@/lib/auth/validate";

export async function POST(request: Request) {
  const body = await readJson(request);
  if (!body) {
    return jsonError("VALIDATION_ERROR", "요청 본문을 읽을 수 없습니다.", 400);
  }

  const parsed = validateLogin(body);
  if ("error" in parsed) {
    return jsonError("VALIDATION_ERROR", parsed.error, 400);
  }

  const stored = await findUserByUsername(parsed.username);
  const matched = stored ? await verifyPassword(parsed.password, stored.passwordHash) : false;
  if (!stored || !matched) {
    return jsonError("UNAUTHORIZED", "아이디 또는 비밀번호가 올바르지 않습니다.", 401);
  }

  return issueAuthResponse({
    id: stored.id,
    username: stored.username,
    name: stored.name,
    role: stored.role,
    department: stored.department,
  });
}
