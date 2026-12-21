"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import {
  AppScreen,
  PrimaryButton,
  SecondaryButton,
} from "@/components/app-screen";
import { HelpButton, HelpDialog } from "@/components/help-dialog";
import { useRegister } from "@/components/register/register-provider";
import { StepBar } from "@/components/step-bar";
import { validateReceiptAmounts } from "@/lib/api/receipts";
import { fieldDefs, fieldHelp } from "@/lib/receipt/catalog";
import {
  amountSourceLabel,
  applyAmountSuggestion,
  invalidateDerivedAmounts,
  validateDraftAmounts,
} from "@/lib/receipt/amounts";
import {
  allFieldsConfirmed,
  confirmedCount,
  formatAmount,
} from "@/lib/receipt/rules";
import {
  docTypes,
  moneyKeys,
  recognitionKeys,
  taxOptions,
  type FieldKey,
  type FieldState,
  type MoneyKey,
  type ReceiptDraft,
  type RecognitionKey,
} from "@/lib/receipt/types";

function StatusTag({ checked }: { checked: boolean }) {
  return (
    <span
      className={`ml-auto rounded px-1.5 py-0.5 text-[11px] font-bold ${
        checked ? "bg-[#e3f0e7] text-green" : "bg-[#fff0cc] text-warn"
      }`}
    >
      {checked ? "확인 완료" : "확인 필요"}
    </span>
  );
}

function ItemCheck({
  checked,
  label,
  onChange,
}: {
  checked: boolean;
  label: string;
  onChange: (checked: boolean) => void;
}) {
  return (
    <label className="flex min-w-[38px] flex-col items-center gap-1 text-[10px] text-blue">
      <input
        type="checkbox"
        checked={checked}
        aria-label={`${label} 확인`}
        onChange={(event) => onChange(event.target.checked)}
      />
      <span>확인</span>
    </label>
  );
}

function resultTone(status: string) {
  if (status === "MATCHED") {
    return "border-green bg-[#e3f0e7] text-green";
  }
  if (status === "INVALID" || status === "MISMATCH") {
    return "border-[#b3261e] bg-[#fdecea] text-red";
  }
  if (status === "DERIVED" || status === "DERIVED_CONFIRMED") {
    return "border-blue bg-[#e7edf7] text-[#27446e]";
  }
  return "border-[#ac7600] bg-[#fff1d5] text-warn";
}

export function FieldsScreen() {
  const router = useRouter();
  const { draft, queue, current, recognizing, updateDraft, recognizeCurrent, reset } =
    useRegister();
  const [helpKey, setHelpKey] = useState<string | null>(null);
  const [checking, setChecking] = useState(false);
  const [serverMessage, setServerMessage] = useState("");

  useEffect(() => {
    if (!draft) {
      router.replace("/register");
      return;
    }
    void recognizeCurrent();
  }, [draft, recognizeCurrent, router]);

  const amounts = useMemo(
    () => (draft ? validateDraftAmounts(draft) : null),
    [draft],
  );

  if (!draft || !amounts) {
    return null;
  }

  const receipt = draft;
  const progress = confirmedCount(receipt);
  const fieldsConfirmed = allFieldsConfirmed(receipt);
  const net = amounts.netAmount;
  const suggestion = amounts.suggestions[0] ?? null;
  const canGoNext =
    !recognizing &&
    receipt.recognized &&
    fieldsConfirmed &&
    receipt.confirmed &&
    !amounts.blocksProceed &&
    !checking;

  function patch(updater: (item: ReceiptDraft) => ReceiptDraft) {
    setServerMessage("");
    updateDraft(updater);
  }

  function resetFieldConfirm(item: ReceiptDraft, key: RecognitionKey): ReceiptDraft {
    return {
      ...item,
      confirmed: false,
      final: false,
      useChecked: false,
      purposeChecked: key === "merchant" ? false : item.purposeChecked,
      fieldChecks: { ...item.fieldChecks, [key]: false },
    };
  }

  function setField(key: FieldKey, value: string) {
    patch((item) => {
      const next = resetFieldConfirm(
        {
          ...item,
          values: { ...item.values, [key]: value },
          states: {
            ...item.states,
            [key]: value === "" ? "unknown" : "entered",
          },
        },
        key,
      );
      return moneyKeys.includes(key as MoneyKey)
        ? invalidateDerivedAmounts(next, key as MoneyKey)
        : next;
    });
  }

  function setState(key: FieldKey, state: FieldState) {
    patch((item) => {
      const values = { ...item.values };
      if (state === "unknown" || state === "na") {
        values[key] = "";
      } else if (state === "zero") {
        values[key] = "0";
      }
      const next = resetFieldConfirm(
        { ...item, values, states: { ...item.states, [key]: state } },
        key,
      );
      return moneyKeys.includes(key as MoneyKey)
        ? invalidateDerivedAmounts(next, key as MoneyKey)
        : next;
    });
  }

  function setCheck(key: RecognitionKey, checked: boolean) {
    patch((item) => ({
      ...item,
      confirmed: false,
      final: false,
      fieldChecks: { ...item.fieldChecks, [key]: checked },
    }));
  }

  function goBack() {
    if (current === 0) {
      router.push("/register");
      return;
    }
    if (
      window.confirm("남은 영수증 등록을 취소할까요? 이미 제출한 건은 유지됩니다.")
    ) {
      reset();
      router.push("/");
    }
  }

  async function runAmountCheck() {
    setChecking(true);
    setServerMessage("");
    try {
      const result = await validateReceiptAmounts(receipt);
      setServerMessage(result.message);
    } catch (caught) {
      setServerMessage(
        caught instanceof Error ? caught.message : "금액 검산을 서버에서 확인하지 못했습니다.",
      );
    } finally {
      setChecking(false);
    }
  }

  async function goNext() {
    if (!canGoNext) {
      return;
    }
    setChecking(true);
    setServerMessage("");
    try {
      const result = await validateReceiptAmounts(receipt);
      if (result.blocksProceed) {
        setServerMessage(result.message);
        return;
      }
      router.push("/register/use");
    } catch (caught) {
      setServerMessage(
        caught instanceof Error ? caught.message : "금액 검산을 서버에서 확인하지 못했습니다.",
      );
    } finally {
      setChecking(false);
    }
  }

  const help = helpKey ? fieldHelp[helpKey] : null;
  const displayMessage = serverMessage || amounts.message;

  return (
    <AppScreen
      onBack={goBack}
      progress={`영수증 ${current + 1} / ${queue.length}`}
      footer={
        <>
          <SecondaryButton onClick={goBack}>
            {current === 0 ? "이전" : "나가기"}
          </SecondaryButton>
          <PrimaryButton disabled={!canGoNext} onClick={() => void goNext()}>
            다음 · 사용 정보
          </PrimaryButton>
        </>
      }
    >
      <StepBar current={1} />
      <div className="mt-1.5 mb-[19px]">
        <h1 className="text-2xl font-bold tracking-[-0.8px]">영수증 내용을 확인하세요</h1>
        <p className="mt-[7px] text-[13px] text-muted">
          사진에 적힌 값을 확인해 주세요. 모르거나 표기되지 않은 정보는 미확인으로 남길 수
          있습니다.
        </p>
      </div>

      {receipt.file ? (
        <div className="rounded-xl bg-[#dce4ef] p-2.5 text-center">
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
      ) : (
        <div className="px-3 py-8 text-center text-muted">영수증 원본 없음</div>
      )}

      <div className="my-3.5 rounded-[18px] border border-[#dce4ed] bg-white/70 px-3.5 py-3">
        <div className="flex items-center justify-between">
          <b>항목 확인 진행률</b>
          <b className="text-blue">
            {progress} / {recognitionKeys.length}개
          </b>
        </div>
        <div className="my-2.5 h-1.5 overflow-hidden rounded bg-[#ccd8e6]">
          <div
            className="h-full bg-blue transition-[width]"
            style={{ width: `${(progress / recognitionKeys.length) * 100}%` }}
          />
        </div>
        <p className="text-xs text-muted">읽지 못한 값도 상태를 확인하고 각각 체크하세요.</p>
      </div>

      <div className="my-3 rounded-[7px] border-l-[3px] border-blue bg-[#e7edf7] px-3 py-2.5 text-xs leading-relaxed text-[#27446e]">
        {recognizing || !receipt.recognized
          ? "영수증을 읽고 있습니다. 잠시만 기다려 주세요."
          : "영수증 원본과 인식값을 비교해 주세요. 잘못 읽힌 정보는 해당 칸에서 수정하고, 미인식 항목도 각각 확인하세요."}
        {receipt.recognized && Object.keys(receipt.states).length === 0
          ? " 읽지 못한 값은 직접 입력하거나 미확인으로 남겨 주세요."
          : ""}
      </div>

      <section className="mt-3.5 rounded-[18px] border border-[#dce4ed] bg-white/70 p-4">
        <h3 className="text-[15px] font-bold">기본 정보</h3>
        <div className="mt-3.5">
          <label className="mb-1.5 flex items-center gap-1.5 text-[13px] font-bold" htmlFor="doc">
            증빙 서류 종류
            <StatusTag checked={Boolean(receipt.fieldChecks.doc)} />
          </label>
          <div className="flex items-center gap-2">
            <select
              id="doc"
              value={receipt.doc}
              onChange={(event) =>
                patch((item) => {
                  const next = resetFieldConfirm({ ...item, doc: event.target.value }, "doc");
                  const required = ["거래명세표", "주문내역", "미확인", "기타"].includes(
                    event.target.value,
                  );
                  return {
                    ...next,
                    evidenceChoice:
                      required || next.evidence.length ? "yes" : "",
                  };
                })
              }
              className="min-h-[46px] min-w-0 flex-1 rounded-[10px] border border-[#b9c7d7] bg-white px-3"
            >
              {docTypes.map((doc) => (
                <option key={doc}>{doc}</option>
              ))}
            </select>
            <ItemCheck
              checked={Boolean(receipt.fieldChecks.doc)}
              label="증빙 서류 종류"
              onChange={(checked) => setCheck("doc", checked)}
            />
          </div>
        </div>
        {fieldDefs.slice(0, 4).map((field) => (
          <FieldRow
            key={field.key}
            fieldKey={field.key}
            label={field.label}
            placeholder={field.placeholder}
            draft={receipt}
            onHelp={() => setHelpKey(field.key)}
            onValue={setField}
            onState={setState}
            onCheck={setCheck}
          />
        ))}
      </section>

      <section className="mt-3.5 rounded-[18px] border border-[#dce4ed] bg-white/70 p-4">
        <h3 className="text-[15px] font-bold">결제 및 세액 정보</h3>
        <FieldRow
          fieldKey="total"
          label="총 결제금액"
          placeholder="0"
          draft={receipt}
          onHelp={() => setHelpKey("total")}
          onValue={setField}
          onState={setState}
          onCheck={setCheck}
        />
        <div className="mt-3.5">
          <label className="mb-1.5 flex items-center gap-1.5 text-[13px] font-bold" htmlFor="tax">
            과세·면세 구분
            <HelpButton label="과세·면세 구분" onClick={() => setHelpKey("tax")} />
            <StatusTag checked={Boolean(receipt.fieldChecks.tax)} />
          </label>
          <div className="flex items-center gap-2">
            <select
              id="tax"
              value={receipt.tax}
              onChange={(event) =>
                patch((item) =>
                  invalidateDerivedAmounts(
                    resetFieldConfirm(
                      { ...item, tax: event.target.value as ReceiptDraft["tax"] },
                      "tax",
                    ),
                    "tax",
                  ),
                )
              }
              className="min-h-[46px] min-w-0 flex-1 rounded-[10px] border border-[#b9c7d7] bg-white px-3"
            >
              {taxOptions.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
            <ItemCheck
              checked={Boolean(receipt.fieldChecks.tax)}
              label="과세·면세 구분"
              onChange={(checked) => setCheck("tax", checked)}
            />
          </div>
        </div>
        <p className="mt-3.5 text-xs font-bold text-muted">
          과세·면세 물품 및 부가세 제외 금액
        </p>
        {fieldDefs.slice(5).map((field) => (
          <FieldRow
            key={field.key}
            fieldKey={field.key}
            label={field.label}
            placeholder={field.placeholder}
            draft={receipt}
            onHelp={() => setHelpKey(field.key)}
            onValue={setField}
            onState={setState}
            onCheck={setCheck}
          />
        ))}
        <label className="mt-3.5 flex items-start gap-2 text-[13px] font-semibold">
          <input
            type="checkbox"
            className="mt-0.5"
            checked={receipt.compositionComplete}
            onChange={(event) =>
              patch((item) =>
                invalidateDerivedAmounts(
                  {
                    ...item,
                    compositionComplete: event.target.checked,
                    confirmed: false,
                    final: false,
                  },
                  "composition",
                ),
              )
            }
          />
          총 결제금액이 과세 공급가액, 면세 물품가액, 부가세로 빠짐없이 구성됩니다.
        </label>
        <button
          type="button"
          onClick={() => void runAmountCheck()}
          disabled={checking || recognizing || !receipt.recognized}
          className="mt-3 min-h-[42px] w-full rounded-[10px] border border-blue bg-white px-3 text-sm font-bold text-blue disabled:opacity-50"
        >
          {checking ? "검산 중..." : "자동 계산 및 검산"}
        </button>
        <div
          className={`my-3 rounded-[7px] border-l-[3px] px-3 py-2.5 text-xs leading-relaxed ${resultTone(amounts.validationStatus)}`}
        >
          {displayMessage}
        </div>
        {suggestion ? (
          <div className="mb-3 rounded-[10px] border border-[#b9c7d7] bg-[#f7f9fc] px-3 py-2.5 text-xs">
            <p>
              {suggestion.formula} 식으로 계산한 후보입니다. 원본 인식값은 바꾸지 않습니다.
            </p>
            <button
              type="button"
              className="mt-2 min-h-[38px] rounded-[8px] bg-blue px-3 font-bold text-white"
              onClick={() =>
                patch((item) => applyAmountSuggestion(item, suggestion))
              }
            >
              계산값 적용
            </button>
          </div>
        ) : null}
        <div className="mt-3 border-t border-line pt-2.5">
          <div className="flex items-center justify-between gap-2 text-xs">
            <span className="flex items-center gap-1 text-muted">
              부가세 제외 금액 (자동 계산)
              <HelpButton label="부가세 제외 금액" onClick={() => setHelpKey("net")} />
            </span>
            <b>
              {amounts.expenseStatus === "PROVISIONAL" ? "잠정 " : ""}
              {formatAmount(net)}
            </b>
          </div>
          <div className="mt-2 flex items-center justify-between gap-2">
            <span className="flex items-center gap-1 text-xs text-muted">
              비용처리 금액
              <HelpButton label="비용처리 금액" onClick={() => setHelpKey("cost")} />
            </span>
            <span className="text-[22px] font-extrabold text-blue">
              {amounts.expenseStatus === "PROVISIONAL" ? "잠정 " : ""}
              {formatAmount(net)}
            </span>
          </div>
          <p className="mt-1 text-xs text-muted">자동 계산 · 총 결제금액 − 부가세</p>
        </div>
      </section>

      <label className="mt-3 flex items-start gap-2 text-[13px] font-semibold">
        <input
          type="checkbox"
          className="mt-0.5"
          checked={receipt.confirmed}
          disabled={!fieldsConfirmed || amounts.blocksProceed}
          onChange={(event) =>
            patch((item) => ({
              ...item,
              confirmed:
                event.target.checked &&
                allFieldsConfirmed(item) &&
                !validateDraftAmounts(item).blocksProceed,
            }))
          }
        />
        영수증 원본과 입력값을 확인했습니다. 미확인 항목은 재무팀이 확인합니다.
      </label>

      <HelpDialog
        open={Boolean(help)}
        title={help?.[0] ?? ""}
        onClose={() => setHelpKey(null)}
      >
        <p>{help?.[1]}</p>
      </HelpDialog>
    </AppScreen>
  );
}

function FieldRow({
  fieldKey,
  label,
  placeholder,
  draft,
  onHelp,
  onValue,
  onState,
  onCheck,
}: {
  fieldKey: FieldKey;
  label: string;
  placeholder: string;
  draft: ReceiptDraft;
  onHelp: () => void;
  onValue: (key: FieldKey, value: string) => void;
  onState: (key: FieldKey, state: FieldState) => void;
  onCheck: (key: RecognitionKey, checked: boolean) => void;
}) {
  const money = moneyKeys.includes(fieldKey as (typeof moneyKeys)[number]);
  const state = draft.states[fieldKey] ?? "unknown";
  const selectValue =
    state === "ai" ? "entered" : state === "calculated" ? "calculated" : state;

  return (
    <div className="mt-3.5">
      <label
        className="mb-1.5 flex items-center gap-1.5 text-[13px] font-bold"
        htmlFor={`f_${fieldKey}`}
      >
        {label}
        <HelpButton label={label} onClick={onHelp} />
        {state === "ai" && !money ? (
          <span className="rounded bg-[#e4ecf8] px-1.5 py-0.5 text-[11px] font-bold text-blue">
            AI 초안
          </span>
        ) : null}
        {money ? (
          <span className="rounded bg-[#eef2f6] px-1.5 py-0.5 text-[11px] font-bold text-muted">
            {amountSourceLabel(draft, fieldKey as MoneyKey)}
          </span>
        ) : null}
        <StatusTag checked={Boolean(draft.fieldChecks[fieldKey])} />
      </label>
      <div className="flex items-center gap-2">
        <input
          id={`f_${fieldKey}`}
          type={fieldKey === "date" ? "date" : money ? "number" : "text"}
          min={money ? 0 : undefined}
          step={money ? 1 : undefined}
          inputMode={money ? "numeric" : undefined}
          value={draft.values[fieldKey]}
          placeholder={placeholder}
          onChange={(event) => onValue(fieldKey, event.target.value)}
          className="min-h-[46px] min-w-0 flex-1 rounded-[10px] border border-[#b9c7d7] bg-white px-3"
        />
        <select
          aria-label={`${label} 확인 상태`}
          value={selectValue}
          onChange={(event) => onState(fieldKey, event.target.value as FieldState)}
          className="min-h-[46px] w-[94px] shrink-0 rounded-[10px] border border-[#b9c7d7] bg-white px-1.5 text-xs"
        >
          <option value="entered">직접 입력</option>
          {state === "calculated" ? <option value="calculated">자동 계산</option> : null}
          {money ? <option value="zero">0원 확인</option> : null}
          <option value="unknown">미확인</option>
          <option value="na">해당 없음</option>
        </select>
        <ItemCheck
          checked={Boolean(draft.fieldChecks[fieldKey])}
          label={label}
          onChange={(checked) => onCheck(fieldKey, checked)}
        />
      </div>
    </div>
  );
}
