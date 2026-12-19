"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { AppScreen, PrimaryButton } from "@/components/app-screen";
import { useRegister } from "@/components/register/register-provider";
import { formatAmount } from "@/lib/receipt/rules";

function SummaryLine({ label, value }: { label: string; value: string }) {
  return (
    <div className="my-2 flex justify-between gap-2.5 text-xs">
      <span className="text-muted">{label}</span>
      <b className="text-right">{value}</b>
    </div>
  );
}

export function DoneScreen() {
  const router = useRouter();
  const { lastSubmitted, queue, current, setCurrent, reset } = useRegister();

  useEffect(() => {
    if (!lastSubmitted) {
      router.replace("/");
    }
  }, [lastSubmitted, router]);

  if (!lastSubmitted) {
    return null;
  }

  const hasNext = current + 1 < queue.length;

  function continueFlow() {
    if (hasNext) {
      setCurrent(current + 1);
      router.push("/register/fields");
      return;
    }
    reset();
    router.push("/");
  }

  return (
    <AppScreen
      footer={
        <PrimaryButton onClick={continueFlow}>
          {hasNext ? "다음 영수증 확인" : "내 영수증 보기"}
        </PrimaryButton>
      }
    >
      <div className="mx-auto mt-6 mb-4 grid h-[65px] w-[65px] place-items-center rounded-full border-2 border-green text-[32px] text-green">
        ✓
      </div>
      <div className="text-center">
        <h1 className="text-2xl font-bold tracking-[-0.8px]">영수증을 제출했습니다</h1>
        <p className="mt-[7px] text-[13px] text-muted">
          {lastSubmitted.status === "확인 요청"
            ? "미확인 항목은 재무팀에 확인 요청으로 전달됩니다."
            : "재무팀 검증 대기 상태로 등록되었습니다."}
        </p>
      </div>
      <section className="mt-3.5 rounded-[18px] border border-[#dce4ed] bg-white/70 p-4">
        <SummaryLine label="거래처" value={lastSubmitted.merchant || "미확인"} />
        <SummaryLine label="결제금액" value={formatAmount(lastSubmitted.total)} />
        <SummaryLine label="상태" value={lastSubmitted.status} />
        <SummaryLine
          label="진행 상황"
          value={`${current + 1} / ${queue.length}건 등록`}
        />
      </section>
    </AppScreen>
  );
}
