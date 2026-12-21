export type AccountGuide = {
  easy: string;
  short: string;
  mean: string;
  examples: string[];
  caution: string;
  keywords: string[];
};

export type SubAccount = {
  name: string;
  guide: AccountGuide;
};

export type ExpenseCategory = {
  account: string;
  subs: SubAccount[];
};

export const fieldHelp: Record<string, [string, string]> = {
  biz: [
    "사업자등록번호",
    "영수증의 사업자번호(사업자등록번호), 보통 10자리입니다. 가맹점번호나 카드번호는 입력하지 않습니다.",
  ],
  merchant: ["거래처", "영수증의 상호, 가맹점명 또는 판매처 이름입니다."],
  date: ["결제일자", "거래일시, 승인일자, 판매일자 등 실제 결제일입니다."],
  approval: [
    "승인번호",
    "카드 승인번호 또는 결제 승인번호입니다. 가맹점번호나 영수증 일련번호와 다릅니다.",
  ],
  total: [
    "총 결제금액",
    "합계, 총액, 결제금액, 승인금액 등 실제 결제한 최종 금액입니다.",
  ],
  supply: [
    "과세 물품 공급가액",
    "과세물품가액, 과세매출, 과세 공급가액 등 부가세가 붙는 물품의 세금 제외 가격입니다. 단순 공급가액 표기는 의미가 불확실할 수 있어 재무팀 확인이 필요합니다.",
  ],
  exempt: [
    "면세 물품가액",
    "면세매출, 면세물품가액 등 부가세가 붙지 않는 물품의 가격입니다. 부가세가 0원이라고 자동으로 면세 처리하지 않습니다.",
  ],
  vat: [
    "부가세",
    "부가가치세, VAT, 세액 등 영수증에 명시된 세금입니다. 표시가 없다면 0원 대신 미확인으로 두세요.",
  ],
  tax: [
    "과세·면세 구분",
    "영수증에 명시된 구분을 선택하세요. 판단하기 어렵다면 미확인으로 두면 됩니다.",
  ],
  net: [
    "부가세 제외 금액",
    "총 결제금액에서 영수증 부가세를 뺀 금액입니다. 과세 공급가액과 면세 물품가액을 구분하여 보존합니다.",
  ],
  cost: [
    "비용처리 금액",
    "이번 프로젝트 요청사항 기준 총 결제금액 − 부가세입니다. 실제 세무상 공제·불공제 여부는 재무팀이 확인합니다.",
  ],
  composition: [
    "세액 구성 확인",
    "총 결제금액이 과세 공급가액, 면세 물품가액, 부가세로 빠짐없이 구성되는지 확인한 뒤에만 합계 검산과 누락 금액 계산을 진행합니다.",
  ],
  notes: [
    "비고사항",
    "영수증의 손글씨 추출 결과는 비고 초안입니다. 확인·수정할 수 있으며 계정과목이나 금액에는 자동 반영하지 않습니다.",
  ],
  account: [
    "계정과목",
    "비용을 사용한 목적에 따라 분류하는 큰 이름입니다. 회사 기준의 계정과목을 선택하세요.",
  ],
  sub: [
    "세부계정",
    "선택한 계정과목 내에서 더 자세한 용도를 구분하는 이름입니다. 세부계정이 있는 계정만 선택합니다.",
  ],
};

export const fieldDefs = [
  { key: "biz", label: "사업자등록번호", placeholder: "123-45-67890" },
  { key: "merchant", label: "거래처", placeholder: "상호명" },
  { key: "date", label: "결제일자", placeholder: "" },
  { key: "approval", label: "승인번호", placeholder: "승인번호" },
  { key: "total", label: "총 결제금액", placeholder: "0" },
  { key: "supply", label: "과세 물품 공급가액", placeholder: "0" },
  { key: "exempt", label: "면세 물품가액", placeholder: "0" },
  { key: "vat", label: "부가세", placeholder: "0" },
] as const;

const extraKeywords: Record<string, string[]> = {
  국내숙박비: ["호텔", "모텔", "숙소", "숙박"],
  국내식비: ["출장 식사", "국내 식사"],
  국내회식비: ["출장 회식"],
  "시외/고속버스비": ["버스", "고속버스", "시외버스"],
  "SRT/KTX비": ["KTX", "SRT", "기차", "철도"],
  택시비: ["택시"],
  유류비: ["주유", "기름값", "주유소"],
  항공비: ["비행기", "항공"],
  해외교통비: ["해외 교통"],
  해외숙박비: ["해외 숙소", "해외 호텔"],
  해외식비: ["해외 식사"],
  해외회식비: ["해외 회식"],
  해외공과금: ["해외 공과금"],
  주차비: ["주차", "주차비"],
  조식대: ["아침", "조식"],
  중식대: ["점심", "중식", "식사"],
  석식대: ["저녁", "석식", "식사"],
  회식대: ["회식"],
  명함: ["명함"],
  청소용품: ["청소"],
  사무용품: ["문구", "볼펜", "사무용품"],
  서비스: ["수수료"],
  우편요금: ["우편", "택배"],
  기타: ["기타"],
};

function nameKeywords(account: string, sub: string) {
  return [account, sub, ...(extraKeywords[sub] ?? [])].filter(Boolean);
}

export function makeGuide(account: string, sub: string): AccountGuide {
  const label = sub || account;
  return {
    easy: label,
    short: sub ? `${account} · ${sub}` : account,
    mean: sub ? `${account}의 세부계정 ${sub}입니다.` : `${account} 계정입니다.`,
    examples: [],
    caution: "최종 분류는 회사의 회계 기준을 따릅니다.",
    keywords: nameKeywords(account, sub),
  };
}

export const expenseCategories: ExpenseCategory[] = [];

let currentCategories = expenseCategories;

export function getExpenseCategories() {
  return currentCategories;
}

export function accountRequiresSub(account: string) {
  const category = currentCategories.find((item) => item.account === account);
  if (!category) {
    return true;
  }
  return category.subs.length > 0;
}

function buildPairs(categories: ExpenseCategory[]) {
  return categories.flatMap((category) => {
    if (!category.subs.length) {
      return [
        {
          account: category.account,
          sub: "",
          guide: makeGuide(category.account, ""),
        },
      ];
    }
    return category.subs.map((sub) => ({
      account: category.account,
      sub: sub.name,
      guide: sub.guide,
    }));
  });
}

export let accountPairs = buildPairs(currentCategories);

export function replaceExpenseCategories(categories: ExpenseCategory[]) {
  currentCategories = categories;
  accountPairs = buildPairs(categories);
}

export function findGuide(account: string, sub: string) {
  return accountPairs.find((pair) => pair.account === account && pair.sub === sub)
    ?.guide;
}

export function pairIndex(account: string, sub: string) {
  return accountPairs.findIndex(
    (pair) => pair.account === account && pair.sub === sub,
  );
}

export const localEmployees = [
  { id: "emp_001", name: "김민수", department: "기술팀" },
  { id: "emp_002", name: "김지연", department: "재무팀" },
  { id: "emp_003", name: "박서준", department: "영업팀" },
  { id: "emp_004", name: "이하은", department: "기술팀" },
  { id: "emp_005", name: "정유진", department: "개발팀" },
];

export const localProjects = [
  { id: "common", name: "공통 업무" },
  { id: "pjt-a", name: "프로젝트 A" },
  { id: "pjt-b", name: "프로젝트 B" },
  { id: "pjt-c", name: "프로젝트 C" },
];
