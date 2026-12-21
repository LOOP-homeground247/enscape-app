export const fieldKeys = [
  "biz",
  "merchant",
  "date",
  "approval",
  "total",
  "supply",
  "exempt",
  "vat",
] as const;

export type FieldKey = (typeof fieldKeys)[number];
export type MoneyKey = "total" | "supply" | "exempt" | "vat";
export type RecognitionKey = "doc" | "tax" | FieldKey;
export type FieldState = "ai" | "entered" | "unknown" | "na" | "zero" | "calculated";
export type TaxKind = "unknown" | "taxable" | "exempt" | "mixed" | "foreign";
export type ReceiptStatus = "검증 대기" | "확인 요청";
export type EvidenceChoice = "" | "yes" | "no";
export type PersonType = "사내" | "외부";

export type FieldValues = Record<FieldKey, string>;
export type FieldStates = Partial<Record<FieldKey, FieldState>>;
export type FieldChecks = Partial<Record<RecognitionKey, boolean>>;

export type ReceiptFile = {
  name: string;
  url: string;
  type: string;
  file?: File;
};

export type Person = {
  name: string;
  type: PersonType;
  detail: string;
};

export type ReceiptDraft = {
  id: string;
  file: ReceiptFile | null;
  values: FieldValues;
  states: FieldStates;
  doc: string;
  tax: TaxKind;
  aiNote: string;
  note: string;
  confirmed: boolean;
  compositionComplete: boolean;
  fieldChecks: FieldChecks;
  purposeChecked: boolean;
  noteChecked: boolean;
  morePurposes: boolean;
  purposeQuery: string;
  useChecked: boolean;
  evidenceChoice: EvidenceChoice;
  purposeText: string;
  account: string;
  sub: string;
  project: string;
  people: Person[];
  evidence: ReceiptFile[];
  final: boolean;
  recognized: boolean;
};

export type SubmittedReceipt = {
  id: string;
  merchant: string;
  date: string;
  sub: string;
  total: number | null;
  status: ReceiptStatus;
  submittedAt: string;
  issues: string[];
};

export type RecognitionResult = {
  doc: string;
  tax: TaxKind;
  aiNote: string;
  values: Partial<Record<FieldKey, string | number | null>>;
  states: FieldStates;
};

export type RecognitionImage = {
  mimeType: string;
  name: string;
  base64: string;
};

export type RecognitionItem = RecognitionResult & {
  image?: RecognitionImage | null;
};

export const docTypes = [
  "미확인",
  "카드매출전표",
  "현금영수증",
  "세금계산서/계산서",
  "카드사 이용확인서",
  "거래명세표",
  "주문내역",
  "간이영수증",
  "해외 영수증",
  "기타",
] as const;

export const taxOptions: { value: TaxKind; label: string }[] = [
  { value: "unknown", label: "미확인" },
  { value: "taxable", label: "과세" },
  { value: "exempt", label: "면세" },
  { value: "mixed", label: "과세·면세 혼합" },
  { value: "foreign", label: "해외 거래" },
];

export const taxLabels: Record<TaxKind, string> = {
  unknown: "미확인",
  taxable: "과세",
  exempt: "면세",
  mixed: "과세·면세 혼합",
  foreign: "해외 거래",
};

export const recognitionKeys: RecognitionKey[] = [
  "doc",
  "biz",
  "merchant",
  "date",
  "approval",
  "total",
  "tax",
  "supply",
  "exempt",
  "vat",
];

export const moneyKeys: MoneyKey[] = ["total", "supply", "exempt", "vat"];
