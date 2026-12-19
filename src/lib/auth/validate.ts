const USERNAME_PATTERN = /^[a-z0-9_]{3,20}$/;

export function normalizeUsername(value: unknown) {
  return typeof value === "string" ? value.trim().toLowerCase() : "";
}

export function normalizeText(value: unknown) {
  return typeof value === "string" ? value.trim() : "";
}

export function validateSignup(input: {
  department: unknown;
  name: unknown;
  username: unknown;
  password: unknown;
}) {
  const department = normalizeText(input.department);
  const name = normalizeText(input.name);
  const username = normalizeUsername(input.username);
  const password = typeof input.password === "string" ? input.password : "";

  if (!department) {
    return { error: "부서를 입력해 주세요." };
  }
  if (!name) {
    return { error: "이름을 입력해 주세요." };
  }
  if (!USERNAME_PATTERN.test(username)) {
    return { error: "아이디는 영문 소문자, 숫자, _ 로 3~20자여야 합니다." };
  }
  if (password.length < 8) {
    return { error: "비밀번호는 8자 이상이어야 합니다." };
  }
  return { department, name, username, password };
}

export function validateLogin(input: { username: unknown; password: unknown }) {
  const username = normalizeUsername(input.username);
  const password = typeof input.password === "string" ? input.password : "";
  if (!username || !password) {
    return { error: "아이디와 비밀번호를 입력해 주세요." };
  }
  return { username, password };
}
