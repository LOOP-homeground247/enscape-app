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
