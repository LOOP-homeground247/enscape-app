"use client";

import { FormEvent, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { AppScreen, PrimaryButton, SecondaryButton } from "@/components/app-screen";
import { AuthField, AuthSelect } from "@/components/auth/auth-field";
import { useAuth } from "@/components/auth/auth-provider";
import { AuthRequestError, listDepartments, signup } from "@/lib/api/auth";

export function SignupScreen() {
  const router = useRouter();
  const { refresh } = useAuth();
  const [departments, setDepartments] = useState<{ id: string; name: string }[]>([]);
  const [department, setDepartment] = useState("");
  const [name, setName] = useState("");
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [pending, setPending] = useState(false);

  useEffect(() => {
    listDepartments()
      .then(setDepartments)
      .catch(() => {
        setDepartments([]);
        setError("부서 목록을 불러오지 못했습니다. 잠시 후 다시 시도해 주세요.");
      });
  }, []);

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setPending(true);
    try {
      await signup({ department, name, username, password });
      await refresh();
      router.replace("/");
    } catch (caught) {
      setError(
        caught instanceof AuthRequestError
          ? caught.message
          : "가입하지 못했습니다. 잠시 후 다시 시도해 주세요.",
      );
    } finally {
      setPending(false);
    }
  }

  return (
    <AppScreen
      progress="회원가입"
      backHref="/login"
      footer={
        <>
          <SecondaryButton type="button" onClick={() => router.push("/login")}>
            로그인
          </SecondaryButton>
          <PrimaryButton type="submit" form="signup-form" disabled={pending || !departments.length}>
            {pending ? "가입 중" : "회원가입"}
          </PrimaryButton>
        </>
      }
    >
      <div className="mt-1.5 mb-[19px]">
        <h1 className="text-2xl font-bold tracking-[-0.8px]">회원가입</h1>
        <p className="mt-[7px] text-[13px] text-muted">
          부서, 이름, 아이디, 비밀번호를 입력해 주세요.
        </p>
      </div>

      <form
        id="signup-form"
        method="post"
        onSubmit={onSubmit}
        className="rounded-[18px] border border-[#dce4ed] bg-white/70 p-4"
      >
        <AuthSelect
          id="department"
          label="부서"
          value={department}
          onChange={(event) => setDepartment(event.target.value)}
        >
          <option value="">부서를 선택하세요</option>
          {departments.map((item) => (
            <option key={item.id} value={item.name}>
              {item.name}
            </option>
          ))}
        </AuthSelect>
        <AuthField
          id="name"
          label="이름"
          autoComplete="name"
          value={name}
          onChange={(event) => setName(event.target.value)}
        />
        <AuthField
          id="username"
          label="아이디"
          autoComplete="username"
          placeholder="영문 소문자, 숫자, _"
          value={username}
          onChange={(event) => setUsername(event.target.value)}
        />
        <AuthField
          id="password"
          label="비밀번호"
          type="password"
          autoComplete="new-password"
          placeholder="8자 이상"
          value={password}
          onChange={(event) => setPassword(event.target.value)}
        />
        {error ? <p className="mt-3 text-[13px] font-semibold text-red">{error}</p> : null}
      </form>

      <p className="mt-4 text-center text-[13px] text-muted">
        이미 계정이 있으면{" "}
        <Link href="/login" className="font-bold text-blue">
          로그인
        </Link>
        하세요.
      </p>
    </AppScreen>
  );
}
