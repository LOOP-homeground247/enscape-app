"use client";

import {
  createContext,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import {
  listOcrModels,
  recognizeReceipt,
  submitReceipt,
  type OcrModel,
} from "@/lib/api/receipts";
import { createDraft, fileFromInput } from "@/lib/receipt/draft";
import { fieldKeys, type ReceiptDraft, type SubmittedReceipt } from "@/lib/receipt/types";

const MODEL_STORAGE_KEY = "yeongsujjak_ocr_model";

type RegisterContextValue = {
  queue: ReceiptDraft[];
  current: number;
  draft: ReceiptDraft | null;
  lastSubmitted: SubmittedReceipt | null;
  models: OcrModel[];
  selectedModel: string;
  recognizing: boolean;
  setSelectedModel: (modelId: string) => void;
  addFiles: (files: FileList | null) => void;
  removeFile: (index: number) => void;
  updateDraft: (updater: (draft: ReceiptDraft) => ReceiptDraft) => void;
  setCurrent: (index: number) => void;
  recognizeCurrent: () => Promise<void>;
  submitCurrent: () => Promise<SubmittedReceipt | null>;
  reset: () => void;
};

const RegisterContext = createContext<RegisterContextValue | null>(null);

function readStoredModel() {
  if (typeof window === "undefined") {
    return "";
  }
  return window.sessionStorage.getItem(MODEL_STORAGE_KEY) ?? "";
}

export function RegisterProvider({ children }: { children: ReactNode }) {
  const [queue, setQueue] = useState<ReceiptDraft[]>([]);
  const [current, setCurrent] = useState(0);
  const [lastSubmitted, setLastSubmitted] = useState<SubmittedReceipt | null>(null);
  const [models, setModels] = useState<OcrModel[]>([]);
  const [selectedModel, setSelectedModelState] = useState("");
  const [recognizing, setRecognizing] = useState(false);
  const selectedModelRef = useRef("");
  const recognizedIds = useRef(new Set<string>());
  const inflight = useRef<Promise<void> | null>(null);

  useEffect(() => {
    let cancelled = false;
    void listOcrModels()
      .then((items) => {
        if (cancelled) {
          return;
        }
        setModels(items);
        const stored = readStoredModel();
        const next =
          items.find((item) => item.id === stored && item.configured)?.id ??
          items.find((item) => item.configured)?.id ??
          items[0]?.id ??
          "";
        selectedModelRef.current = next;
        setSelectedModelState(next);
      })
      .catch(() => {
        if (!cancelled) {
          setModels([]);
        }
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const value = useMemo<RegisterContextValue>(() => {
    const draft = queue[current] ?? null;

    return {
      queue,
      current,
      draft,
      lastSubmitted,
      models,
      selectedModel,
      recognizing,
      setSelectedModel(modelId) {
        const model = models.find((item) => item.id === modelId);
        if (!model?.configured) {
          return;
        }
        selectedModelRef.current = modelId;
        setSelectedModelState(modelId);
        window.sessionStorage.setItem(MODEL_STORAGE_KEY, modelId);
      },
      addFiles(files) {
        const selected = Array.from(files ?? []);
        if (!selected.length) {
          return;
        }
        setQueue((prev) => [
          ...prev,
          ...selected.map((file) => createDraft(fileFromInput(file))),
        ]);
      },
      removeFile(index) {
        setQueue((prev) => {
          const target = prev[index];
          if (target?.file) {
            URL.revokeObjectURL(target.file.url);
          }
          if (target) {
            recognizedIds.current.delete(target.id);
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
        if (inflight.current) {
          await inflight.current;
          return;
        }
        const target = queue[current];
        if (!target || target.recognized || recognizedIds.current.has(target.id)) {
          return;
        }
        const run = (async () => {
          setRecognizing(true);
          let result;
          try {
            result = await recognizeReceipt(target.file, selectedModelRef.current || undefined);
          } catch {
            result = {
              doc: "미확인" as const,
              tax: "unknown" as const,
              aiNote: "",
              values: {},
              states: {},
            };
          }
          recognizedIds.current.add(target.id);
          setQueue((prev) =>
            prev.map((item) => {
              if (item.id !== target.id) {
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
        })();
        inflight.current = run;
        try {
          await run;
        } finally {
          inflight.current = null;
          setRecognizing(false);
        }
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
        recognizedIds.current.clear();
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
        setRecognizing(false);
      },
    };
  }, [current, lastSubmitted, models, queue, recognizing, selectedModel]);

  return <RegisterContext.Provider value={value}>{children}</RegisterContext.Provider>;
}

export function useRegister() {
  const context = useContext(RegisterContext);
  if (!context) {
    throw new Error("등록 화면에서만 사용할 수 있습니다.");
  }
  return context;
}
