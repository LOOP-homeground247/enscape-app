import {
  expenseCategories,
  localEmployees,
  localProjects,
} from "@/lib/receipt/catalog";
import {
  calcNet,
  issueList,
  parseMoney,
  receiptStatus,
} from "@/lib/receipt/rules";
import type {
  ReceiptDraft,
  RecognitionResult,
  SubmittedReceipt,
} from "@/lib/receipt/types";
import { fetchMe, readUserId } from "@/lib/api/auth";

const STORAGE_KEY = "yeongsujjak.receipts.v1";

function receiptStorageKey() {
  const userId = readUserId();
  return userId ? `${STORAGE_KEY}.${userId}` : STORAGE_KEY;
}

export async function getMe() {
  return fetchMe();
}

export async function searchEmployees(query: string) {
  const keyword = query.trim();
  if (!keyword) {
    return [];
  }
  return localEmployees.filter((employee) =>
    `${employee.name} ${employee.department}`.includes(keyword),
  );
}

export async function listProjects() {
  return localProjects;
}

export async function listExpenseCategories() {
  return expenseCategories;
}

export async function recognizeReceipt(): Promise<RecognitionResult> {
  return {
    doc: "미확인",
    tax: "unknown",
    aiNote: "",
    values: {},
    states: {},
  };
}

function readStored(): SubmittedReceipt[] {
  if (typeof window === "undefined") {
    return [];
  }
  const raw = window.localStorage.getItem(receiptStorageKey());
  if (!raw) {
    return [];
  }
  try {
    const parsed = JSON.parse(raw) as SubmittedReceipt[];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function writeStored(items: SubmittedReceipt[]) {
  window.localStorage.setItem(receiptStorageKey(), JSON.stringify(items));
}

export async function listReceipts(status: "all" | SubmittedReceipt["status"] = "all") {
  const items = readStored();
  if (status === "all") {
    return items;
  }
  return items.filter((item) => item.status === status);
}

export async function submitReceipt(draft: ReceiptDraft): Promise<SubmittedReceipt> {
  const issues = issueList(draft);
  const record: SubmittedReceipt = {
    id: draft.id,
    merchant: draft.values.merchant,
    date: draft.values.date,
    sub: draft.sub,
    total: parseMoney(draft.values.total),
    status: receiptStatus(draft),
    submittedAt: new Date().toISOString(),
    issues,
  };
  writeStored([record, ...readStored().filter((item) => item.id !== record.id)]);
  return {
    ...record,
    issues,
  };
}

export function netAmountOf(draft: ReceiptDraft) {
  return calcNet(draft);
}
