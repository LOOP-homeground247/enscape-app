import { accountRequiresSub, fieldDefs } from "./catalog";
import { amountBlocksProceed, validateDraftAmounts } from "./amounts";
import {
  moneyKeys,
  recognitionKeys,
  type FieldKey,
  type MoneyKey,
  type ReceiptDraft,
} from "./types";

export const evidenceRules: Record<
  string,
  { reason: string; docs: string; required: boolean }
> = {
  거래명세표: {
    reason:
      "거래명세표는 거래 품목과 금액을 보여 주지만 실제 결제 증빙이 별도로 필요할 수 있습니다.",
    docs: "카드매출전표, 현금영수증 또는 거래에 맞는 결제 증빙",
    required: true,
  },
  주문내역: {
    reason: "주문·구매 내역만으로 실제 결제 여부를 확인하기 어렵습니다.",
    docs: "결제 완료 내역, 카드매출전표 또는 현금영수증",
    required: true,
  },
  간이영수증: {
    reason:
      "간이영수증은 거래 내용과 사내 지출 기준에 따라 별도 증빙이 필요할 수 있습니다.",
    docs: "카드매출전표, 현금영수증, 세금계산서 등 거래에 맞는 증빙",
    required: false,
  },
  미확인: {
    reason:
      "등록한 서류의 유형을 확인하지 못했습니다. 결제를 확인할 수 있는 추가 서류를 첨부해 주세요.",
    docs: "결제 증빙 또는 원본 증빙 재발급본",
    required: true,
  },
  기타: {
    reason: "기타 서류만으로 결제 증빙이 충분한지 판단하기 어렵습니다.",
    docs: "거래와 결제를 확인할 수 있는 증빙",
    required: true,
  },
};

export const evidenceGuide = [
  [
    "거래명세표·주문내역만 있어 결제 증빙이 부족한 경우",
    "카드매출전표·현금영수증·거래에 맞는 결제 증빙",
  ],
  [
    "영수증의 주요 정보가 누락되거나 결제 사실을 확인하기 어려운 경우",
    "재발급 영수증·카드 결제내역",
  ],
  [
    "결제는 확인되지만 구매 품목 상세 내역이 필요한 경우",
    "거래명세표·상세 구매내역",
  ],
  [
    "판매자와 결제대행사 정보가 달라 실제 거래처 확인이 필요한 경우",
    "실제 판매자의 거래내역·결제 증빙",
  ],
  [
    "간이영수증 등 증빙이 충분한지 확인이 필요한 경우",
    "재무팀 기준에 적합한 증빙",
  ],
  [
    "출장·지출결의 등 사내 규정상 별도 자료가 필요한 경우",
    "출장 관련 자료·지출결의서 등",
  ],
] as const;

export function formatAmount(value: string | number | null | undefined) {
  if (value === null || value === undefined || value === "") {
    return "미확인";
  }
  const amount = Number(value);
  if (!Number.isFinite(amount)) {
    return "미확인";
  }
  return `${amount.toLocaleString("ko-KR")}원`;
}

export function parseMoney(value: string) {
  if (value === "" || value === null || value === undefined) {
    return null;
  }
  const amount = Number(value);
  if (!Number.isFinite(amount) || amount < 0) {
    return null;
  }
  return amount;
}

export function moneyOf(draft: ReceiptDraft, key: MoneyKey) {
  return parseMoney(draft.values[key]);
}

export function calcNet(draft: ReceiptDraft) {
  const net = validateDraftAmounts(draft).netAmount;
  return net === null ? null : Number(net);
}

export function amountGap(draft: ReceiptDraft) {
  const result = validateDraftAmounts(draft);
  if (result.difference !== null) {
    return Number(result.difference);
  }
  if (result.validationStatus === "MATCHED") {
    return 0;
  }
  return null;
}

export function allFieldsConfirmed(draft: ReceiptDraft) {
  return recognitionKeys.every((key) => draft.fieldChecks[key] === true);
}

export function confirmedCount(draft: ReceiptDraft) {
  return recognitionKeys.filter((key) => draft.fieldChecks[key]).length;
}

export function evidenceNeeded(draft: ReceiptDraft) {
  return Boolean(evidenceRules[draft.doc]?.required);
}

export function evidenceRequired(draft: ReceiptDraft) {
  return evidenceNeeded(draft) || draft.evidenceChoice === "yes";
}

export function evidenceReady(draft: ReceiptDraft) {
  if (evidenceNeeded(draft)) {
    return draft.evidence.length > 0;
  }
  return (
    Boolean(draft.evidenceChoice) &&
    (draft.evidenceChoice === "no" || draft.evidence.length > 0)
  );
}

export function shownValue(draft: ReceiptDraft, key: FieldKey) {
  if (draft.states[key] === "na") {
    return "해당 없음 · 확인 필요";
  }
  if (moneyKeys.includes(key as MoneyKey)) {
    return formatAmount(draft.values[key]);
  }
  return draft.values[key] || "미확인";
}

export function issueList(draft: ReceiptDraft) {
  const issues: string[] = [];
  for (const field of fieldDefs) {
    if (draft.values[field.key] === "") {
      issues.push(
        `${field.label}${draft.states[field.key] === "na" ? " 해당 없음 · 적용 여부 확인" : " 미확인"}`,
      );
    }
  }
  if (draft.tax === "unknown") {
    issues.push("과세·면세 구분 미확인");
  }
  const amounts = validateDraftAmounts(draft);
  if (amounts.validationStatus === "INVALID") {
    issues.push(amounts.message);
  } else if (amounts.validationStatus === "MISMATCH") {
    issues.push(amounts.difference ? "금액 구성 합계 불일치" : amounts.message);
  } else if (
    amounts.validationStatus === "INSUFFICIENT" &&
    !draft.compositionComplete &&
    moneyKeys.every((key) => draft.values[key] !== "")
  ) {
    issues.push("세액 구성 범위 미확인");
  } else if (
    amounts.validationStatus === "DERIVED" ||
    amounts.validationStatus === "DERIVED_CONFIRMED"
  ) {
    issues.push("계산값 사용 · 재무 확인 필요");
  }
  if (draft.values.biz && draft.values.biz.replace(/\D/g, "").length !== 10) {
    issues.push("사업자등록번호 형식 확인");
  }
  if (evidenceRequired(draft)) {
    issues.push(
      draft.evidence.length ? "추가 증빙 첨부 · 재무 확인 필요" : "추가 결제 증빙 확인 필요",
    );
  }
  return issues;
}

export function fieldsReady(draft: ReceiptDraft) {
  return allFieldsConfirmed(draft) && draft.confirmed && !amountBlocksProceed(draft);
}

export function canProceedUse(draft: ReceiptDraft) {
  return Boolean(
    draft.account &&
      (!accountRequiresSub(draft.account) || draft.sub) &&
      draft.purposeChecked &&
      draft.project &&
      (!draft.aiNote || draft.noteChecked) &&
      evidenceReady(draft) &&
      draft.useChecked,
  );
}

export function reviewReady(draft: ReceiptDraft) {
  return Boolean(
    draft.final &&
      draft.confirmed &&
      draft.useChecked &&
      evidenceReady(draft) &&
      allFieldsConfirmed(draft) &&
      !amountBlocksProceed(draft),
  );
}

export function receiptStatus(draft: ReceiptDraft) {
  return issueList(draft).length ? "확인 요청" : "검증 대기";
}
