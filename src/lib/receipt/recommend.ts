import { getExpenseCategories, pairIndex } from "./catalog";

export type Recommendation = {
  title: string;
  question: string;
  rows: { account: string; sub: string; title: string; desc: string }[];
};

function rowsForSubs(subs: string[], titleFor: (account: string, sub: string) => string, desc: string) {
  return getExpenseCategories().flatMap((category) =>
    category.subs
      .filter((sub) => subs.includes(sub.name))
      .map((sub) => ({
        account: category.account,
        sub: sub.name,
        title: titleFor(category.account, sub.name),
        desc,
      })),
  );
}

export function recommendPurpose(merchant: string, purposeText: string): Recommendation {
  const text = purposeText.trim();
  const source = text || merchant;
  if (/주유|충전소|주유소|오일뱅크/.test(source)) {
    return {
      title: "차량 주유 비용으로 보입니다.",
      question: "비용 구분을 선택하세요.",
      rows: rowsForSubs(["유류비"], (account, sub) => `${account} · ${sub}`, "업무 이동 중 주유"),
    };
  }
  if (/커피|카페|음료|간식|스타벅스|다과/.test(source)) {
    return {
      title: "음료 또는 간식 비용으로 보입니다.",
      question: "비용 구분을 선택하세요.",
      rows: rowsForSubs(
        ["기타"],
        (account, sub) => `${account} · ${sub}`,
        "직원 간식·음료 등 기타 사용",
      ).filter((row) => row.account.includes("복리후생비")),
    };
  }
  if (/식당|한식|음식|식사|점심|저녁|도시락|국밥|치킨|분식|횟집|중식/.test(source)) {
    const mealSubs = /저녁|석식/.test(source)
      ? ["석식대"]
      : /아침|조식/.test(source)
        ? ["조식대"]
        : /점심|중식/.test(source)
          ? ["중식대"]
          : ["중식대", "석식대"];
    return {
      title: "식사 비용으로 보입니다.",
      question: "비용 구분과 식사 종류를 선택하세요.",
      rows: rowsForSubs(
        mealSubs,
        (account, sub) => `${account} · ${sub}`,
        "사내 식사 비용",
      ).filter((row) => row.account.includes("복리후생비")),
    };
  }

  const rules: [RegExp, string][] = [
    [/택시/, "택시비"],
    [/고속버스|시외버스|버스/, "시외/고속버스비"],
    [/KTX|SRT|기차|철도/, "SRT/KTX비"],
    [/비행기|항공/, "항공비"],
    [/호텔|숙소|숙박/, "국내숙박비"],
    [/주차/, "주차비"],
    [/문구|사무용품/, "사무용품"],
    [/청소/, "청소용품"],
    [/명함/, "명함"],
    [/우편|택배/, "우편요금"],
  ];
  const hits = rules.filter(([pattern]) => pattern.test(source));
  if (hits.length === 1) {
    const [, sub] = hits[0];
    const rows = rowsForSubs([sub], (account, name) => `${account} · ${name}`, `${text ? "설명하신 사용 목적" : "거래처 명칭"} 기준 추천`);
    return {
      title: `${sub} 비용으로 보입니다.`,
      question: `${text ? "설명하신 사용 목적" : "거래처 명칭"}을 기준으로 추천합니다. 맞는지 확인하세요.`,
      rows,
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
