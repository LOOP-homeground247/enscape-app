import { apiFetch, ApiRequestError } from "@/lib/api/client";
import { fetchMe } from "@/lib/api/auth";
import {
  makeGuide,
  replaceExpenseCategories,
  type ExpenseCategory,
} from "@/lib/receipt/catalog";
import {
  amountInputFromDraft,
  type AmountCheckResult,
} from "@/lib/receipt/amounts";
import { calcNet } from "@/lib/receipt/rules";
import type {
  ReceiptDraft,
  ReceiptFile,
  RecognitionItem,
  RecognitionResult,
  SubmittedReceipt,
} from "@/lib/receipt/types";

type Employee = {
  id: string;
  name: string;
  department: string;
};

type Project = {
  id: string;
  name: string;
};

type ApiExpenseSub = {
  name: string;
};

type ApiExpenseCategory = {
  account: string;
  subs: ApiExpenseSub[];
};

type ReceiptSubmitResponse = {
  id: string;
  status: SubmittedReceipt["status"];
  issues: string[];
  netAmount: number | null;
  submittedAt: string;
};

const emptyRecognition: RecognitionResult = {
  doc: "미확인",
  tax: "unknown",
  aiNote: "",
  values: {},
  states: {},
};

export async function getMe() {
  return fetchMe();
}

async function readJson<T>(response: Response) {
  return (await response.json()) as T;
}

async function toFile(item: ReceiptFile) {
  if (item.file) {
    return item.file;
  }
  const blob = await fetch(item.url).then((response) => response.blob());
  return new File([blob], item.name, { type: item.type || blob.type });
}

function toExpenseCategory(item: ApiExpenseCategory): ExpenseCategory {
  return {
    account: item.account,
    subs: item.subs.map((sub) => ({
      name: sub.name,
      guide: makeGuide(item.account, sub.name),
    })),
  };
}

export async function searchEmployees(query: string) {
  const keyword = query.trim();
  if (!keyword) {
    return [];
  }
  const response = await apiFetch(`/api/employees?query=${encodeURIComponent(keyword)}`);
  const body = await readJson<{ items: Employee[] }>(response);
  return body.items;
}

export async function listProjects() {
  const response = await apiFetch("/api/projects");
  const body = await readJson<{ items: Project[] }>(response);
  return body.items;
}

export async function listExpenseCategories() {
  const response = await apiFetch("/api/expense-categories");
  const body = await readJson<{ items: ApiExpenseCategory[] }>(response);
  const categories = body.items.map(toExpenseCategory);
  replaceExpenseCategories(categories);
  return categories;
}

export type OcrModel = {
  id: string;
  name: string;
  provider: string;
  description: string;
  configured: boolean;
};

export async function listOcrModels() {
  const response = await apiFetch("/api/ocr/models");
  const body = await readJson<{ items: OcrModel[] }>(response);
  return body.items;
}

function asRecognitionItem(value: RecognitionItem | RecognitionResult): RecognitionItem {
  return {
    doc: value.doc || "미확인",
    tax: value.tax || "unknown",
    aiNote: value.aiNote || "",
    values: value.values ?? {},
    states: value.states ?? {},
    image: "image" in value ? value.image : null,
  };
}

export async function recognizeReceipt(
  file: ReceiptFile | null,
  model?: string,
): Promise<RecognitionItem[]> {
  if (!file) {
    return [emptyRecognition];
  }
  const form = new FormData();
  form.append("file", await toFile(file));
  if (model) {
    form.append("model", model);
  }
  try {
    const response = await apiFetch("/api/receipts/recognize", {
      method: "POST",
      body: form,
    });
    const body = await readJson<RecognitionItem[] | { items?: RecognitionItem[] } | RecognitionResult>(
      response,
    );
    if (Array.isArray(body)) {
      return body.length ? body.map(asRecognitionItem) : [emptyRecognition];
    }
    if (body && typeof body === "object" && "items" in body && Array.isArray(body.items)) {
      return body.items.length ? body.items.map(asRecognitionItem) : [emptyRecognition];
    }
    return [asRecognitionItem(body as RecognitionResult)];
  } catch (error) {
    if (error instanceof ApiRequestError && error.code === "OCR_UNAVAILABLE") {
      return [emptyRecognition];
    }
    throw error;
  }
}

export async function listReceipts(status: "all" | SubmittedReceipt["status"] = "all") {
  const query = status === "all" ? "" : `?status=${encodeURIComponent(status)}`;
  const response = await apiFetch(`/api/receipts${query}`);
  const body = await readJson<{ items: SubmittedReceipt[] }>(response);
  return body.items.map((item) => ({
    ...item,
    issues: item.issues ?? [],
  }));
}

export async function submitReceipt(draft: ReceiptDraft): Promise<SubmittedReceipt> {
  if (!draft.file) {
    throw new Error("영수증 원본이 필요합니다.");
  }

  const form = new FormData();
  form.append(
    "payload",
    JSON.stringify({
      doc: draft.doc,
      tax: draft.tax,
      values: draft.values,
      states: draft.states,
      fieldChecks: draft.fieldChecks,
      compositionComplete: draft.compositionComplete,
      currency: "KRW",
      account: draft.account,
      sub: draft.sub,
      project: draft.project,
      people: draft.people,
      note: draft.note,
      evidenceChoice: draft.evidenceChoice,
    }),
  );
  form.append("receipt", await toFile(draft.file));
  for (const evidence of draft.evidence) {
    form.append("evidence", await toFile(evidence));
  }

  const response = await apiFetch("/api/receipts", {
    method: "POST",
    body: form,
  });
  const result = await readJson<ReceiptSubmitResponse>(response);
  return {
    id: result.id,
    merchant: draft.values.merchant,
    date: draft.values.date,
    sub: draft.sub,
    total: draft.values.total === "" ? null : Number(draft.values.total),
    status: result.status,
    submittedAt: result.submittedAt,
    issues: result.issues,
  };
}

export async function validateReceiptAmounts(
  draft: ReceiptDraft,
): Promise<AmountCheckResult> {
  const response = await apiFetch("/api/receipts/validate-amounts", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(amountInputFromDraft(draft)),
  });
  return readJson<AmountCheckResult>(response);
}

export function netAmountOf(draft: ReceiptDraft) {
  return calcNet(draft);
}
