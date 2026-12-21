"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import {
  AppScreen,
  PrimaryButton,
  SecondaryButton,
} from "@/components/app-screen";
import { useRegister } from "@/components/register/register-provider";
import { StepBar } from "@/components/step-bar";
import { validateDraftAmounts } from "@/lib/receipt/amounts";
import {
  evidenceRequired,
  formatAmount,
  issueList,
  reviewReady,
  shownValue,
} from "@/lib/receipt/rules";
import { taxLabels } from "@/lib/receipt/types";

function SummaryLine({ label, value }: { label: string; value: string }) {
  return (
    <div className="my-2 flex justify-between gap-2.5 text-xs">
      <span className="text-muted">{label}</span>
      <b className="text-right">{value}</b>
    </div>
  );
}

export function ReviewScreen() {
  const router = useRouter();
  const { draft, queue, current, updateDraft, submitCurrent } = useRegister();
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!draft) {
      router.replace("/register");
    }
  }, [draft, router]);

  if (!draft) {
    return null;
  }

  const receipt = draft;
  const issues = issueList(receipt);
  const amounts = validateDraftAmounts(receipt);
  const net = amounts.netAmount;

  async function submit() {
    if (!reviewReady(receipt) || submitting) {
      return;
    }
    setSubmitting(true);
    setError("");
    try {
      await submitCurrent();
      router.push("/register/done");
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "제출하지 못했습니다.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <AppScreen
      backHref="/register/use"
      progress={`영수증 ${current + 1} / ${queue.length}`}
      footer={
        <>
          <SecondaryButton onClick={() => router.push("/register/use")}>
            이전
          </SecondaryButton>
          <PrimaryButton disabled={!reviewReady(receipt) || submitting} onClick={submit}>
            제출하기
          </PrimaryButton>
        </>
      }
    >
      <StepBar current={3} />
      <div className="mt-1.5 mb-[19px]">
        <h1 className="text-2xl font-bold tracking-[-0.8px]">제출 내용을 확인하세요</h1>
        <p className="mt-[7px] text-[13px] text-muted">
          제출 후 재무팀에서 영수증과 ERP 전표를 검증합니다.
        </p>
        {error ? <p className="mt-2 text-[13px] font-bold text-warn">{error}</p> : null}
      </div>

      <section className="mt-3.5 rounded-[18px] border border-[#dce4ed] bg-white/70 p-4">
        <div className="flex items-center justify-between">
          <h3 className="text-[15px] font-bold">영수증 정보</h3>
          <button
            type="button"
            onClick={() => router.push("/register/fields")}
            className="text-sm font-bold text-blue"
          >
            수정
          </button>
        </div>
        {receipt.file ? (
          <div className="mt-3 rounded-xl bg-[#dce4ef] p-2.5 text-center">
            <a href={receipt.file.url} target="_blank" rel="noopener noreferrer">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={receipt.file.url}
                alt="등록한 영수증 원본 (눌러서 확대)"
                className="mx-auto max-h-60 max-w-full object-contain"
              />
            </a>
            <p className="mt-1 text-xs text-muted">사진을 눌러 확대</p>
          </div>
        ) : null}
        <SummaryLine label="거래처" value={shownValue(receipt, "merchant")} />
        <SummaryLine label="사업자등록번호" value={shownValue(receipt, "biz")} />
        <SummaryLine label="결제일자" value={shownValue(receipt, "date")} />
        <SummaryLine label="승인번호" value={shownValue(receipt, "approval")} />
        <SummaryLine label="과세·면세 구분" value={taxLabels[receipt.tax]} />
        <SummaryLine label="총 결제금액" value={shownValue(receipt, "total")} />
        <SummaryLine label="과세 물품 공급가액" value={shownValue(receipt, "supply")} />
        <SummaryLine label="면세 물품가액" value={shownValue(receipt, "exempt")} />
        <SummaryLine label="부가세" value={shownValue(receipt, "vat")} />
        <SummaryLine
          label="부가세 제외 금액"
          value={`${amounts.expenseStatus === "PROVISIONAL" ? "잠정 " : ""}${formatAmount(net)}`}
        />
        <SummaryLine label="금액 검산" value={amounts.message} />
        <div className="mt-3 flex items-center justify-between border-t border-line pt-2.5">
          <b>비용처리 금액</b>
          <span className="text-[22px] font-extrabold text-blue">
            {amounts.expenseStatus === "PROVISIONAL" ? "잠정 " : ""}
            {formatAmount(net)}
          </span>
        </div>
      </section>

      <section className="mt-3.5 rounded-[18px] border border-[#dce4ed] bg-white/70 p-4">
        <div className="flex items-center justify-between">
          <h3 className="text-[15px] font-bold">사용 정보 및 증빙</h3>
          <button
            type="button"
            onClick={() => router.push("/register/use")}
            className="text-sm font-bold text-blue"
          >
            수정
          </button>
        </div>
        <SummaryLine
          label="사용 목적"
          value={receipt.sub ? `${receipt.account} / ${receipt.sub}` : receipt.account}
        />
        <SummaryLine label="프로젝트" value={receipt.project} />
        <SummaryLine label="동반 인원" value={`${receipt.people.length}명 (본인 제외)`} />
        <div className="rounded-[10px] bg-[#edf2f9] px-2.5 py-2">
          {receipt.people.length ? (
            receipt.people.map((person, index) => (
              <div
                key={`${person.name}-${index}`}
                className="flex justify-between gap-2 border-b border-line py-2 text-[13px] last:border-0"
              >
                <b>{person.name}</b>
                <span>
                  {person.detail || "소속 미입력"} · {person.type}
                </span>
              </div>
            ))
          ) : (
            <p className="text-xs text-muted">동반 인원 없음</p>
          )}
        </div>
        <SummaryLine label="비고" value={receipt.note || "없음"} />
        <SummaryLine
          label="추가 증빙"
          value={evidenceRequired(receipt) ? `${receipt.evidence.length}개 첨부` : "해당 없음"}
        />
        {evidenceRequired(receipt)
          ? receipt.evidence.map((file) => (
              <p key={file.url} className="text-xs text-muted">
                {file.name}
              </p>
            ))
          : null}
      </section>

      {issues.length ? (
        <div className="my-3 rounded-[7px] border-l-[3px] border-[#ac7600] bg-[#fff1d5] px-3 py-2.5 text-xs text-warn">
          <b>재무팀 확인 요청 · {issues.length}개</b>
          <ul className="my-1.5 list-disc pl-4">
            {issues.map((issue) => (
              <li key={issue}>{issue}</li>
            ))}
          </ul>
          <div>누락 값을 0으로 임의 입력하지 않습니다. 재무팀 확인 상태로 제출됩니다.</div>
        </div>
      ) : (
        <div className="my-3 rounded-[7px] border-l-[3px] border-green bg-[#e3f0e7] px-3 py-2.5 text-xs text-green">
          입력값 검토 완료 · 재무팀 검증 대기로 제출합니다.
        </div>
      )}

      <label className="mt-3 flex items-start gap-2 text-[13px] font-semibold">
        <input
          type="checkbox"
          className="mt-0.5"
          checked={receipt.final}
          onChange={(event) =>
            updateDraft((item) => ({ ...item, final: event.target.checked }))
          }
        />
        제출 내용과 미확인 항목을 확인했습니다.
      </label>
    </AppScreen>
  );
}
