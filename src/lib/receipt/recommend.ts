import { findGuide, pairIndex } from "./catalog";

export type Recommendation = {
  title: string;
  question: string;
  rows: { account: string; sub: string; title: string; desc: string }[];
};

const choices = {
  meal: {
    title: "식사 비용으로 보입니다.",
    question: "누구와 식사하셨나요?",
    rows: [
      {
        account: "복리후생비",
        sub: "식대",
        title: "혼자 또는 사내 직원과 식사",
        desc: "업무 중 식사, 직원 점심, 야근 식대",
      },
      {
        account: "기업업무추진비",
        sub: "식대",
        title: "거래처 및 외부 인원과 식사",
        desc: "고객 미팅, 협력사와의 식사",
      },
    ],
  },
  drink: {
    title: "음료 또는 간식 비용으로 보입니다.",
    question: "어떤 목적으로 구매하셨나요?",
    rows: [
      {
        account: "회의비",
        sub: "다과",
        title: "회의용 음료·다과",
        desc: "회의 중 제공한 커피, 다과",
      },
      {
        account: "복리후생비",
        sub: "간식",
        title: "직원 간식·음료",
        desc: "사무실이나 현장에서 마실 음료",
      },
    ],
  },
  fuel: {
    title: "차량 주유 비용으로 보입니다.",
    question: "어떤 차량에 주유하셨나요?",
    rows: [
      {
        account: "차량유지비",
        sub: "유류비(승용차)",
        title: "승용차",
        desc: "업무용 승용차 주유",
      },
      {
        account: "차량유지비",
        sub: "유류비(화물차)",
        title: "화물차",
        desc: "업무용 화물차 주유",
      },
    ],
  },
} satisfies Record<string, Recommendation>;

export function recommendPurpose(merchant: string, purposeText: string): Recommendation {
  const text = purposeText.trim();
  const source = text || merchant;
  if (/주유|충전소|주유소|오일뱅크/.test(source)) {
    return choices.fuel;
  }
  if (/커피|카페|음료|간식|스타벅스|다과/.test(source)) {
    return choices.drink;
  }
  if (/식당|한식|음식|식사|점심|저녁|도시락|국밥|치킨|분식|횟집|중식/.test(source)) {
    return choices.meal;
  }

  const rules: [RegExp, string, string][] = [
    [/택시|버스|기차|교통|철도/, "여비교통비", "교통비"],
    [/호텔|숙소|숙박/, "여비교통비", "숙박비"],
    [/주차|통행료/, "차량유지비", "주차·통행료"],
    [/공구|작업 도구/, "소모품비", "공구"],
    [/문구|사무용품/, "소모품비", "사무용품"],
    [/책|도서|서점/, "소모품비", "도서"],
  ];
  const hits = rules.filter(([pattern]) => pattern.test(source));
  if (hits.length === 1) {
    const [, account, sub] = hits[0];
    const guide = findGuide(account, sub);
    return {
      title: `${guide?.easy ?? sub} 비용으로 보입니다.`,
      question: `${text ? "설명하신 사용 목적" : "거래처 명칭"}을 기준으로 추천합니다. 맞는지 확인하세요.`,
      rows: [
        {
          account,
          sub,
          title: guide?.easy ?? sub,
          desc: guide?.short ?? "",
        },
      ],
    };
  }

  return {
    title: "사용 목적을 확인해 주세요.",
    question: "추천 근거가 충분하지 않습니다. 일반적인 사용 상황을 선택하거나 검색해 주세요.",
    rows: [],
  };
}

export function selectedPairIndex(account: string, sub: string) {
  return pairIndex(account, sub);
}
