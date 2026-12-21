"use client";

import { FormEvent, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { AppScreen, PrimaryButton, SecondaryButton } from "@/components/app-screen";
import { AuthField } from "@/components/auth/auth-field";
import { useAuth } from "@/components/auth/auth-provider";
import { AuthRequestError, login } from "@/lib/api/auth";

export function LoginScreen() {
  const router = useRouter();
  const { refresh } = useAuth();
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [pending, setPending] = useState(false);

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setPending(true);
    try {
      await login({ username, password });
      await refresh();
      router.replace("/");
    } catch (caught) {
      setError(
        caught instanceof AuthRequestError
          ? caught.message
          : "로그인하지 못했습니다. 잠시 후 다시 시도해 주세요.",
      );
    } finally {
      setPending(false);
    }
  }

  return (
    <AppScreen
      progress="로그인"
      footer={
        <>
          <SecondaryButton type="button" onClick={() => router.push("/signup")}>
            회원가입
          </SecondaryButton>
          <PrimaryButton type="submit" form="login-form" disabled={pending}>
            {pending ? "확인 중" : "로그인"}
          </PrimaryButton>
        </>
      }
    >
      <div className="mt-1.5 mb-[19px]">
        <h1 className="text-2xl font-bold tracking-[-0.8px]">로그인</h1>
        <p className="mt-[7px] text-[13px] text-muted">
          아이디와 비밀번호를 입력해 주세요.
        </p>
      </div>

      <form
        id="login-form"
        method="post"
        onSubmit={onSubmit}
        className="rounded-[18px] border border-[#dce4ed] bg-white/70 p-4"
      >
        <AuthField
          id="username"
          label="아이디"
          autoComplete="username"
          value={username}
          onChange={(event) => setUsername(event.target.value)}
        />
        <AuthField
          id="password"
          label="비밀번호"
          type="password"
          autoComplete="current-password"
          value={password}
          onChange={(event) => setPassword(event.target.value)}
        />
        {error ? <p className="mt-3 text-[13px] font-semibold text-red">{error}</p> : null}
      </form>

      <p className="mt-4 text-center text-[13px] text-muted">
        계정이 없으면{" "}
        <Link href="/signup" className="font-bold text-blue">
          회원가입
        </Link>
        을 진행하세요.
      </p>
    </AppScreen>
  );
}
