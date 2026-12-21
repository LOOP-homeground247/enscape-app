import type { FieldState, MoneyKey, ReceiptDraft, TaxKind } from "./types";

export const amountKeys: MoneyKey[] = ["total", "supply", "exempt", "vat"];

export type AmountSource =
  | "OCR"
  | "AI_EXTRACTED"
  | "USER"
  | "CALCULATED"
  | "APPROVED_RULE"
  | "NONE";

export type AmountStatus =
  | "MATCHED"
  | "DERIVED"
  | "DERIVED_CONFIRMED"
  | "INSUFFICIENT"
  | "MISMATCH"
  | "INVALID";

export type AmountSuggestion = {
  field: MoneyKey;
  value: string;
  source: "CALCULATED";
  formula: string;
  dependencies: MoneyKey[];
  requiresConfirmation: boolean;
};

export type AmountCheckResult = {
  currency: string;
  validationStatus: AmountStatus;
  difference: string | null;
  independentlyVerified: boolean;
  suggestions: AmountSuggestion[];
  netAmount: string | null;
  expenseAmount: string | null;
  expenseStatus: "CALCULATED" | "PROVISIONAL" | null;
  warnings: string[];
  message: string;
  blocksProceed: boolean;
};

export type AmountCheckInput = {
  currency?: string;
  tax: TaxKind | string;
  compositionComplete: boolean;
  samePaymentScope?: boolean;
  values: Partial<Record<MoneyKey, string>>;
  states?: Partial<Record<MoneyKey, FieldState | string>>;
  fieldChecks?: Partial<Record<MoneyKey, boolean>>;
};

const fieldLabels: Record<MoneyKey, string> = {
  total: "총 결제금액",
  supply: "과세 물품 공급가액",
  exempt: "면세 물품가액",
  vat: "부가세",
};

const formulas: Record<MoneyKey, string> = {
  total: "S + E + V",
  supply: "T - E - V",
  exempt: "T - S - V",
  vat: "T - S - E",
};

const independentSources = new Set<AmountSource>([
  "OCR",
  "AI_EXTRACTED",
  "USER",
  "APPROVED_RULE",
]);

type ParsedField = {
  kind: "ok" | "missing" | "invalid";
  value: number | null;
  source: AmountSource;
  confirmed: boolean;
};

function currencyScale(currency: string) {
  const code = currency.toUpperCase();
  if (code === "KRW" || code === "JPY") {
    return 0;
  }
  return 2;
}

function moneyText(value: number | null, currency: string) {
  if (value === null) {
    return null;
  }
  return value.toFixed(currencyScale(currency));
}

function formatMoney(value: number | null, currency: string) {
  if (value === null) {
    return "미확인";
  }
  const formatted = value.toLocaleString("ko-KR", {
    minimumFractionDigits: currencyScale(currency),
    maximumFractionDigits: currencyScale(currency),
  });
  return currency.toUpperCase() === "KRW" ? `${formatted}원` : `${formatted} ${currency.toUpperCase()}`;
}

function sourceFromState(state: string | undefined, hasValue: boolean): AmountSource {
  if (!hasValue) {
    return "NONE";
  }
  if (state === "ai") {
    return "AI_EXTRACTED";
  }
  if (state === "calculated") {
    return "CALCULATED";
  }
  if (state === "entered" || state === "zero") {
    return "USER";
  }
  return "USER";
}

function parseAmount(value: string | undefined, currency: string): ParsedField["kind"] | number {
  if (value === undefined || value === null || String(value).trim() === "") {
    return "missing";
  }
  const text = String(value).replace(/,/g, "").trim();
  const amount = Number(text);
  if (!Number.isFinite(amount) || amount < 0) {
    return "invalid";
  }
  const scale = currencyScale(currency);
  const fraction = text.includes(".") ? text.split(".")[1] ?? "" : "";
  if (fraction.length > scale) {
    return "invalid";
  }
  if (scale === 0 && !Number.isInteger(amount)) {
    return "invalid";
  }
  return amount;
}

function normalize(input: AmountCheckInput) {
  const currency = (input.currency || "KRW").toUpperCase();
  const fields = {} as Record<MoneyKey, ParsedField>;
  for (const key of amountKeys) {
    const state = input.states?.[key];
    const raw = input.values[key] ?? "";
    const parsed = state === "unknown" || state === "na" ? (raw === "" ? "missing" : parseAmount(raw, currency)) : parseAmount(raw, currency);
    const kind = parsed === "missing" || parsed === "invalid" ? parsed : "ok";
    const value = kind === "ok" ? (parsed as number) : null;
    fields[key] = {
      kind,
      value,
      source: sourceFromState(state, kind === "ok"),
      confirmed: Boolean(input.fieldChecks?.[key]),
    };
  }
  return {
    currency,
    tax: input.tax || "unknown",
    compositionComplete: Boolean(input.compositionComplete),
    samePaymentScope: input.samePaymentScope !== false,
    fields,
  };
}

function present(field: ParsedField) {
  return field.kind === "ok" && field.value !== null;
}

function independent(field: ParsedField) {
  return present(field) && independentSources.has(field.source);
}

function derive(target: MoneyKey, values: Partial<Record<MoneyKey, number>>) {
  const total = values.total ?? 0;
  const supply = values.supply ?? 0;
  const exempt = values.exempt ?? 0;
  const vat = values.vat ?? 0;
  if (target === "total") {
    return supply + exempt + vat;
  }
  if (target === "supply") {
    return total - exempt - vat;
  }
  if (target === "exempt") {
    return total - supply - vat;
  }
  return total - supply - exempt;
}

function classificationConflict(
  tax: string,
  values: Partial<Record<MoneyKey, number | null>>,
) {
  if (tax === "taxable" && values.exempt != null && values.exempt !== 0) {
    return "과세 거래인데 면세 물품가액이 있습니다. 원본 또는 입력값을 확인해 주세요.";
  }
  if (tax === "exempt") {
    if (values.supply != null && values.supply !== 0) {
      return "면세 거래인데 과세 공급가액이 있습니다. 원본 또는 입력값을 확인해 주세요.";
    }
    if (values.vat != null && values.vat !== 0) {
      return "면세 거래인데 부가세가 있습니다. 원본 또는 입력값을 확인해 주세요.";
    }
    if (values.total != null && values.exempt != null && values.exempt !== values.total) {
      return "면세 거래의 면세 물품가액이 총 결제금액과 다릅니다. 원본 또는 입력값을 확인해 주세요.";
    }
  }
  return null;
}

function formulaOrder(target: MoneyKey): MoneyKey[] {
  if (target === "supply") {
    return ["total", "exempt", "vat"];
  }
  if (target === "exempt") {
    return ["total", "supply", "vat"];
  }
  if (target === "vat") {
    return ["total", "supply", "exempt"];
  }
  return ["supply", "exempt", "vat"];
}

function netExpense(
  fields: Record<MoneyKey, ParsedField>,
  suggestion: AmountSuggestion | null,
  currency: string,
) {
  let total = present(fields.total) ? fields.total.value : null;
  let vat = present(fields.vat) ? fields.vat.value : null;
  let provisional = false;
  if (suggestion?.field === "vat" && total !== null && vat === null) {
    vat = Number(suggestion.value);
    provisional = true;
  }
  if (suggestion?.field === "total" && vat !== null && total === null) {
    total = Number(suggestion.value);
    provisional = true;
  }
  if (fields.total.source === "CALCULATED" || fields.vat.source === "CALCULATED") {
    provisional = true;
  }
  if (total === null || vat === null || vat > total) {
    return { netAmount: null, expenseAmount: null, expenseStatus: null };
  }
  const text = moneyText(total - vat, currency);
  return {
    netAmount: text,
    expenseAmount: text,
    expenseStatus: provisional ? ("PROVISIONAL" as const) : ("CALCULATED" as const),
  };
}

function result(partial: Partial<AmountCheckResult> & Pick<AmountCheckResult, "currency" | "validationStatus" | "message">): AmountCheckResult {
  const status = partial.validationStatus;
  return {
    currency: partial.currency,
    validationStatus: status,
    difference: partial.difference ?? null,
    independentlyVerified: partial.independentlyVerified ?? false,
    suggestions: partial.suggestions ?? [],
    netAmount: partial.netAmount ?? null,
    expenseAmount: partial.expenseAmount ?? null,
    expenseStatus: partial.expenseStatus ?? null,
    warnings: partial.warnings ?? [],
    message: partial.message,
    blocksProceed: status === "INVALID" || status === "MISMATCH",
  };
}

export function validateAmounts(input: AmountCheckInput): AmountCheckResult {
  const data = normalize(input);
  const { currency, tax, fields } = data;
  const invalid = amountKeys.filter((key) => fields[key].kind === "invalid");
  if (invalid.length) {
    return result({
      currency,
      validationStatus: "INVALID",
      message: `${invalid.map((key) => fieldLabels[key]).join(", ")} 값이 올바르지 않습니다. 음수이거나 형식을 확인해 주세요.`,
    });
  }

  const presentValues = Object.fromEntries(
    amountKeys.filter((key) => present(fields[key])).map((key) => [key, fields[key].value as number]),
  ) as Partial<Record<MoneyKey, number>>;

  if (
    presentValues.total !== undefined &&
    presentValues.vat !== undefined &&
    presentValues.vat > presentValues.total
  ) {
    return result({
      currency,
      validationStatus: "INVALID",
      message: "부가세가 총 결제금액보다 큽니다. 원본 또는 입력값을 확인해 주세요.",
    });
  }

  const conflict = classificationConflict(tax, {
    total: presentValues.total ?? null,
    supply: presentValues.supply ?? null,
    exempt: presentValues.exempt ?? null,
    vat: presentValues.vat ?? null,
  });
  if (conflict) {
    const amounts = netExpense(fields, null, currency);
    return result({
      currency,
      validationStatus: "MISMATCH",
      message: conflict,
      ...amounts,
    });
  }

  const missing = amountKeys.filter((key) => !present(fields[key]));
  const independentCount = amountKeys.filter((key) => independent(fields[key])).length;
  const calculatedKeys = amountKeys.filter(
    (key) => fields[key].source === "CALCULATED" && present(fields[key]),
  );
  const compositionReady = data.compositionComplete && data.samePaymentScope;
  let status: AmountStatus = "INSUFFICIENT";
  let message =
    "부가세 또는 세액 구성을 확인할 수 없어 역산할 수 없습니다. 미확인 상태로 재무팀에 전달할 수 있습니다.";
  let difference: string | null = null;
  let independentlyVerified = false;
  const suggestions: AmountSuggestion[] = [];

  if (missing.length === 0) {
    const expected =
      (presentValues.supply ?? 0) + (presentValues.exempt ?? 0) + (presentValues.vat ?? 0);
    const gap = (presentValues.total ?? 0) - expected;
    if (gap !== 0 && independentCount >= 3) {
      status = "MISMATCH";
      difference = moneyText(gap, currency);
      message = `총 결제금액과 세액 구성의 합계가 ${formatMoney(Math.abs(gap), currency)} 차이 납니다. 원본 또는 입력값을 확인해 주세요.`;
    } else if (!compositionReady) {
      status = "INSUFFICIENT";
      message =
        "세액 구성 범위가 확인되지 않아 합계 검산을 보류합니다. 미확인 상태로 재무팀에 전달할 수 있습니다.";
    } else if (calculatedKeys.length || independentCount < 4) {
      const confirmed = calculatedKeys.every((key) => fields[key].confirmed);
      status = confirmed ? "DERIVED_CONFIRMED" : "DERIVED";
      message =
        "계산값이 포함되어 있어 독립 검산 일치로 보지 않습니다. 계산 출처를 유지한 채 확인해 주세요.";
    } else {
      status = "MATCHED";
      independentlyVerified = true;
      message = `금액이 일치합니다. ${formatMoney(presentValues.supply ?? 0, currency).replace("원", "")} + ${formatMoney(presentValues.exempt ?? 0, currency).replace("원", "")} + ${formatMoney(presentValues.vat ?? 0, currency).replace("원", "")} = ${formatMoney(presentValues.total ?? 0, currency)}`;
    }
  } else if (missing.length === 1 && compositionReady) {
    const target = missing[0];
    const deps = amountKeys.filter((key) => key !== target);
    if (deps.every((key) => independent(fields[key]))) {
      const derived = derive(target, presentValues);
      const trial = { ...presentValues, [target]: derived };
      const derivedConflict = classificationConflict(tax, {
        total: trial.total ?? null,
        supply: trial.supply ?? null,
        exempt: trial.exempt ?? null,
        vat: trial.vat ?? null,
      });
      const outOfRange =
        derived < 0 ||
        (target !== "total" && trial.total !== undefined && derived > trial.total);
      if (outOfRange || derivedConflict) {
        status = "MISMATCH";
        message =
          derivedConflict ||
          `${fieldLabels[target]} 계산값이 금액 범위를 벗어나 적용할 수 없습니다. 원본 또는 입력값을 확인해 주세요.`;
      } else {
        status = "DERIVED";
        const parts = formulaOrder(target).map((key) =>
          formatMoney(presentValues[key] ?? 0, currency).replace("원", ""),
        );
        const formulaValues = target === "total" ? parts.join(" + ") : parts.join(" − ");
        suggestions.push({
          field: target,
          value: moneyText(derived, currency) ?? "0",
          source: "CALCULATED",
          formula: formulas[target],
          dependencies: deps,
          requiresConfirmation: true,
        });
        message = `${fieldLabels[target]} 계산 후보: ${formatMoney(derived, currency)} (${formulaValues}). 영수증 또는 거래 내역을 확인한 후 적용해 주세요.`;
      }
    } else {
      message =
        "계산에 필요한 금액이 독립적으로 확인되지 않아 역산할 수 없습니다. 미확인 상태로 재무팀에 전달할 수 있습니다.";
    }
  } else if (!compositionReady && missing.length <= 1) {
    message =
      "세액 구성 범위가 확인되지 않아 역산과 합계 검산을 보류합니다. 미확인 상태로 재무팀에 전달할 수 있습니다.";
  }

  const amounts = netExpense(fields, suggestions[0] ?? null, currency);
  return result({
    currency,
    validationStatus: status,
    message,
    difference,
    independentlyVerified,
    suggestions,
    ...amounts,
  });
}

export function amountInputFromDraft(draft: ReceiptDraft): AmountCheckInput {
  return {
    currency: "KRW",
    tax: draft.tax,
    compositionComplete: draft.compositionComplete,
    samePaymentScope: true,
    values: {
      total: draft.values.total,
      supply: draft.values.supply,
      exempt: draft.values.exempt,
      vat: draft.values.vat,
    },
    states: {
      total: draft.states.total,
      supply: draft.states.supply,
      exempt: draft.states.exempt,
      vat: draft.states.vat,
    },
    fieldChecks: {
      total: draft.fieldChecks.total,
      supply: draft.fieldChecks.supply,
      exempt: draft.fieldChecks.exempt,
      vat: draft.fieldChecks.vat,
    },
  };
}

export function validateDraftAmounts(draft: ReceiptDraft) {
  return validateAmounts(amountInputFromDraft(draft));
}

export function amountSourceLabel(draft: ReceiptDraft, key: MoneyKey) {
  const state = draft.states[key];
  const value = draft.values[key];
  if (state === "calculated" && value !== "") {
    return "자동 계산";
  }
  if (state === "ai" && value !== "") {
    return "AI 추출";
  }
  if ((state === "entered" || state === "zero") && value !== "") {
    return "직접 입력";
  }
  if (value !== "") {
    return "직접 입력";
  }
  return "미확인";
}

export function invalidateDerivedAmounts(
  draft: ReceiptDraft,
  changed: MoneyKey | "tax" | "composition",
): ReceiptDraft {
  const values = { ...draft.values };
  const states = { ...draft.states };
  const fieldChecks = { ...draft.fieldChecks };
  for (const key of amountKeys) {
    if (key === changed) {
      continue;
    }
    if (states[key] === "calculated") {
      values[key] = "";
      states[key] = "unknown";
      fieldChecks[key] = false;
    }
  }
  return {
    ...draft,
    values,
    states,
    fieldChecks,
    confirmed: false,
    final: false,
    useChecked: false,
  };
}

export function applyAmountSuggestion(
  draft: ReceiptDraft,
  suggestion: AmountSuggestion,
): ReceiptDraft {
  if (draft.values[suggestion.field] !== "" && draft.states[suggestion.field] !== "calculated") {
    return draft;
  }
  return {
    ...draft,
    values: { ...draft.values, [suggestion.field]: suggestion.value.replace(/\.0+$/, "") },
    states: { ...draft.states, [suggestion.field]: "calculated" },
    fieldChecks: { ...draft.fieldChecks, [suggestion.field]: false },
    confirmed: false,
    final: false,
    useChecked: false,
  };
}

export function amountBlocksProceed(draft: ReceiptDraft) {
  return validateDraftAmounts(draft).blocksProceed;
}
