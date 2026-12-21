import {
  fieldKeys,
  type FieldValues,
  type ReceiptDraft,
  type ReceiptFile,
} from "./types";

export function emptyValues(): FieldValues {
  return Object.fromEntries(fieldKeys.map((key) => [key, ""])) as FieldValues;
}

export function createDraft(file: ReceiptDraft["file"] = null): ReceiptDraft {
  return {
    id: crypto.randomUUID(),
    file,
    values: emptyValues(),
    states: {},
    doc: "미확인",
    tax: "unknown",
    aiNote: "",
    note: "",
    confirmed: false,
    compositionComplete: false,
    fieldChecks: {},
    purposeChecked: false,
    noteChecked: false,
    morePurposes: false,
    purposeQuery: "",
    useChecked: false,
    evidenceChoice: "",
    purposeText: "",
    account: "",
    sub: "",
    project: "",
    people: [],
    evidence: [],
    final: false,
    recognized: false,
  };
}

export function fileFromInput(file: File): ReceiptFile {
  return {
    name: file.name,
    url: URL.createObjectURL(file),
    type: file.type,
    file,
  };
}

export function fileFromBase64(image: {
  mimeType: string;
  name: string;
  base64: string;
}): ReceiptFile {
  const binary = atob(image.base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i += 1) {
    bytes[i] = binary.charCodeAt(i);
  }
  const file = new File([bytes], image.name, { type: image.mimeType || "image/jpeg" });
  return fileFromInput(file);
}
