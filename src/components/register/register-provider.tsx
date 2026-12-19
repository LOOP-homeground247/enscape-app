"use client";

import {
  createContext,
  useContext,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import { recognizeReceipt, submitReceipt } from "@/lib/api/receipts";
import { createDraft, fileFromInput } from "@/lib/receipt/draft";
import { fieldKeys, type ReceiptDraft, type SubmittedReceipt } from "@/lib/receipt/types";

type RegisterContextValue = {
  queue: ReceiptDraft[];
  current: number;
  draft: ReceiptDraft | null;
  lastSubmitted: SubmittedReceipt | null;
  addFiles: (files: FileList | null) => void;
  removeFile: (index: number) => void;
  updateDraft: (updater: (draft: ReceiptDraft) => ReceiptDraft) => void;
  setCurrent: (index: number) => void;
  recognizeCurrent: () => Promise<void>;
  submitCurrent: () => Promise<SubmittedReceipt | null>;
  reset: () => void;
};

const RegisterContext = createContext<RegisterContextValue | null>(null);

export function RegisterProvider({ children }: { children: ReactNode }) {
  const [queue, setQueue] = useState<ReceiptDraft[]>([]);
  const [current, setCurrent] = useState(0);
  const [lastSubmitted, setLastSubmitted] = useState<SubmittedReceipt | null>(null);

  const value = useMemo<RegisterContextValue>(() => {
    const draft = queue[current] ?? null;

    return {
      queue,
      current,
      draft,
      lastSubmitted,
      addFiles(files) {
        if (!files?.length) {
          return;
        }
        setQueue((prev) => [
          ...prev,
          ...Array.from(files).map((file) => createDraft(fileFromInput(file))),
        ]);
      },
      removeFile(index) {
        setQueue((prev) => {
          const target = prev[index];
          if (target?.file) {
            URL.revokeObjectURL(target.file.url);
          }
          return prev.filter((_, itemIndex) => itemIndex !== index);
        });
      },
      updateDraft(updater) {
        setQueue((prev) =>
          prev.map((item, index) => (index === current ? updater(item) : item)),
        );
      },
      setCurrent,
      async recognizeCurrent() {
        const target = queue[current];
        if (!target || target.recognized) {
          return;
        }
        let result;
        try {
          result = await recognizeReceipt(target.file);
        } catch {
          result = {
            doc: "미확인" as const,
            tax: "unknown" as const,
            aiNote: "",
            values: {},
            states: {},
          };
        }
        setQueue((prev) =>
          prev.map((item, index) => {
            if (index !== current) {
              return item;
            }
            const values = { ...item.values };
            for (const key of fieldKeys) {
              const next = result.values[key];
              if (next !== null && next !== undefined && next !== "") {
                values[key] = String(next);
              }
            }
            return {
              ...item,
              values,
              states: { ...item.states, ...result.states },
              doc: result.doc || item.doc,
              tax: result.tax,
              aiNote: result.aiNote,
              note: item.note || result.aiNote,
              recognized: true,
            };
          }),
        );
      },
      async submitCurrent() {
        const target = queue[current];
        if (!target) {
          return null;
        }
        const submitted = await submitReceipt(target);
        setLastSubmitted(submitted);
        return submitted;
      },
      reset() {
        setQueue((prev) => {
          for (const item of prev) {
            if (item.file) {
              URL.revokeObjectURL(item.file.url);
            }
            for (const evidence of item.evidence) {
              URL.revokeObjectURL(evidence.url);
            }
          }
          return [];
        });
        setCurrent(0);
        setLastSubmitted(null);
      },
    };
  }, [current, lastSubmitted, queue]);

  return <RegisterContext.Provider value={value}>{children}</RegisterContext.Provider>;
}

export function useRegister() {
  const context = useContext(RegisterContext);
  if (!context) {
    throw new Error("등록 화면에서만 사용할 수 있습니다.");
  }
  return context;
}
