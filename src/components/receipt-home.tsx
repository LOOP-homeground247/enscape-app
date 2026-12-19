"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { AppScreen, PrimaryButton } from "@/components/app-screen";
import { useAuth } from "@/components/auth/auth-provider";
import { listReceipts } from "@/lib/api/receipts";
import { formatAmount } from "@/lib/receipt/rules";
import type { ReceiptStatus, SubmittedReceipt } from "@/lib/receipt/types";

const filters: { value: "all" | ReceiptStatus; label: string }[] = [
  { value: "all", label: "전체" },
  { value: "검증 대기", label: "검증 대기" },
  { value: "확인 요청", label: "확인 요청" },
];

export function ReceiptHome() {
  const router = useRouter();
  const { user, ready, logout } = useAuth();
  const [records, setRecords] = useState<SubmittedReceipt[]>([]);
  const [filter, setFilter] = useState<"all" | ReceiptStatus>("all");

  useEffect(() => {
    if (!ready || !user) {
      return;
    }
    listReceipts()
      .then(setRecords)
      .catch(() => setRecords([]));
  }, [ready, user]);

  const visible = useMemo(
    () => records.filter((record) => filter === "all" || record.status === filter),
    [filter, records],
  );

  return (
    <AppScreen
      footer={
        <PrimaryButton onClick={() => router.push("/register")}>
          영수증 등록
        </PrimaryButton>
      }
    >
      <div className="mt-1.5 mb-[19px]">
        <h1 className="text-2xl font-bold tracking-[-0.8px]">내 영수증</h1>
        <p className="mt-[7px] text-[13px] text-muted">
          영수증을 등록하고 제출 상태를 확인하세요.
        </p>
        <button
          type="button"
          onClick={() => void logout()}
          className="mt-2 bg-transparent p-0 text-[13px] font-bold text-blue"
        >
          로그아웃
        </button>
      </div>

      <div className="mt-3.5 rounded-[18px] border border-[#dce4ed] bg-white/70 p-4">
        <div className="flex items-center justify-between gap-3">
          <div>
            <div className="text-xs text-muted">등록된 영수증</div>
            <div className="text-[22px] font-extrabold tracking-[-0.4px] text-blue">
              {records.length}건
            </div>
          </div>
          <button
            type="button"
            onClick={() => router.push("/register")}
            className="min-h-[38px] rounded-xl bg-blue px-3 py-2 text-[13px] font-bold text-white"
          >
            + 영수증 등록
          </button>
        </div>
      </div>

      <div className="my-3 flex gap-2">
        {filters.map((item) => (
          <button
            key={item.value}
            type="button"
            onClick={() => setFilter(item.value)}
            className={`flex-1 border-b-2 py-2.5 text-xs font-semibold ${
              filter === item.value
                ? "border-blue text-blue"
                : "border-transparent text-muted"
            }`}
          >
            {item.label}
          </button>
        ))}
      </div>

      {visible.length ? (
        visible.map((record) => (
          <article
            key={record.id}
            className="mt-2.5 flex items-center gap-3 rounded-xl border border-line bg-white p-3"
          >
            <div className="min-w-0 flex-1">
              <b className="block break-all">{record.merchant || "거래처 미확인"}</b>
              <span className="text-xs text-muted">
                {record.date || "결제일 미확인"} · {record.sub || "세부계정 미확인"}
              </span>
              <div className="mt-1.5">
                <span
                  className={`inline-block rounded px-1.5 py-0.5 text-[11px] font-bold ${
                    record.status === "확인 요청"
                      ? "bg-[#fff0cc] text-warn"
                      : "bg-[#e1e7ee] text-[#536274]"
                  }`}
                >
                  {record.status}
                </span>
              </div>
            </div>
            <b>{formatAmount(record.total)}</b>
          </article>
        ))
      ) : (
        <div className="px-3 py-8 text-center text-muted">
          등록된 영수증이 없습니다.
          <br />
          새 영수증을 등록해 보세요.
        </div>
      )}
    </AppScreen>
  );
}
