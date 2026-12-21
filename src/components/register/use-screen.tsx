"use client";

import { useEffect, useMemo, useState, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import {
  AppScreen,
  PrimaryButton,
  SecondaryButton,
} from "@/components/app-screen";
import { HelpButton, HelpDialog } from "@/components/help-dialog";
import { useRegister } from "@/components/register/register-provider";
import { StepBar } from "@/components/step-bar";
import {
  listExpenseCategories,
  listProjects,
  searchEmployees,
} from "@/lib/api/receipts";
import {
  accountPairs,
  fieldHelp,
  findGuide,
  type ExpenseCategory,
} from "@/lib/receipt/catalog";
import { fileFromInput } from "@/lib/receipt/draft";
import { recommendPurpose } from "@/lib/receipt/recommend";
import {
  canProceedUse,
  evidenceNeeded,
  evidenceRequired,
  evidenceRules,
  evidenceGuide,
  formatAmount,
} from "@/lib/receipt/rules";
import type { ReceiptDraft } from "@/lib/receipt/types";

export function UseScreen() {
  const router = useRouter();
  const { draft, queue, current, updateDraft } = useRegister();
  const [query, setQuery] = useState("");
  const [employees, setEmployees] = useState<
    { id: string; name: string; department: string }[]
  >([]);
  const [projects, setProjects] = useState<{ id: string; name: string }[]>([]);
  const [categories, setCategories] = useState<ExpenseCategory[]>([]);
  const [extName, setExtName] = useState("");
  const [extOrg, setExtOrg] = useState("");
  const [help, setHelp] = useState<{ title: string; body: ReactNode } | null>(null);

  useEffect(() => {
    if (!draft) {
      router.replace("/register");
    }
  }, [draft, router]);

  useEffect(() => {
    listProjects()
      .then(setProjects)
      .catch(() => setProjects([]));
    listExpenseCategories()
      .then(setCategories)
      .catch(() => setCategories([]));
  }, []);

  useEffect(() => {
    let cancelled = false;
    searchEmployees(query)
      .then((items) => {
        if (!cancelled) {
          setEmployees(items);
        }
      })
      .catch(() => {
        if (!cancelled) {
          setEmployees([]);
        }
      });
    return () => {
      cancelled = true;
    };
  }, [query]);

  const recommendation = useMemo(
    () =>
      draft
        ? recommendPurpose(draft.values.merchant, draft.purposeText)
        : null,
    [draft, categories],
  );

  if (!draft || !recommendation) {
    return null;
  }

  const receipt = draft;
  const guide = findGuide(receipt.account, receipt.sub);
  const selectedCategory = categories.find(
    (category) => category.account === receipt.account,
  );
  const subs = selectedCategory?.subs ?? [];
  const requiresSub = selectedCategory ? selectedCategory.subs.length > 0 : true;
  const forcedEvidence = evidenceNeeded(receipt);
  const needsEvidence = evidenceRequired(receipt);
  const rule = evidenceRules[receipt.doc];
  const missing = (["merchant", "date", "total", "biz"] as const)
    .filter((key) => !receipt.values[key] && receipt.states[key] !== "na")
    .map((key) => fieldHelp[key][0]);

  function patch(updater: (item: ReceiptDraft) => ReceiptDraft) {
    updateDraft((item) => {
      const next = updater(item);
      return { ...next, useChecked: false, final: false };
    });
  }

  function choosePurpose(account: string, sub: string) {
    patch((item) => ({
      ...item,
      account,
      sub,
      purposeChecked: false,
      morePurposes: false,
    }));
  }

  function openAccountHelp(account: string, sub: string) {
    const data = findGuide(account, sub);
    setHelp({
      title: sub ? `${data?.easy ?? sub} · ${account} > ${sub}` : account,
      body: data ? (
        <div className="space-y-3">
          <p className="font-bold">{data.mean}</p>
          <div>
            <b>이럴 때 고릅니다.</b>
            <ul className="mt-1 list-disc pl-5">
              {data.examples.map((example) => (
                <li key={example}>{example}</li>
              ))}
            </ul>
          </div>
          <p>
            <b>헷갈리기 쉬운 경우</b>
            <br />
            {data.caution}
          </p>
          <p className="text-xs text-muted">최종 분류는 회사의 회계 기준을 따릅니다.</p>
        </div>
      ) : (
        <p>회사 기준에 맞는 계정과목과 세부계정을 선택하세요.</p>
      ),
    });
  }

  const purposeQuery = receipt.purposeQuery.replace(/\s/g, "");
  const purposeMatches = accountPairs.filter((pair) => {
    if (!purposeQuery) {
      return true;
    }
    return [pair.account, pair.sub, pair.guide.easy, pair.guide.short, ...pair.guide.keywords]
      .join("")
      .replace(/\s/g, "")
      .includes(purposeQuery);
  });

  return (
    <AppScreen
      backHref="/register/fields"
      progress={`영수증 ${current + 1} / ${queue.length}`}
      footer={
        <>
          <SecondaryButton onClick={() => router.push("/register/fields")}>
            이전
          </SecondaryButton>
          <PrimaryButton
            disabled={!canProceedUse(receipt)}
            onClick={() => router.push("/register/review")}
          >
            다음 · 제출 확인
          </PrimaryButton>
        </>
      }
    >
      <StepBar current={2} />
      <div className="mt-1.5 mb-[19px]">
        <h1 className="text-2xl font-bold tracking-[-0.8px]">사용 정보를 입력하세요</h1>
        <p className="mt-[7px] text-[13px] text-muted">
          회사 업무에 어떻게 사용했는지 알려주세요.
        </p>
      </div>

      <section className="mt-3.5 rounded-[18px] border border-[#dce4ed] bg-white/70 p-4">
        <div className="flex items-center justify-between">
          <h3 className="text-[15px] font-bold">동반 인원</h3>
          <span className="text-[22px] font-extrabold text-blue">
            {receipt.people.length}명
          </span>
        </div>
        <div className="my-2.5 rounded-xl bg-[#e4edf9] p-3 text-blue">
          <b className="text-xl">총 사용 인원 {receipt.people.length + 1}명</b>
          <p className="mt-1 text-[13px]">
            본인 1명 · 사내 {receipt.people.filter((person) => person.type === "사내").length}명
            · 외부 {receipt.people.filter((person) => person.type === "외부").length}명
          </p>
        </div>
        <label className="mb-1.5 block text-[13px] font-bold" htmlFor="employee">
          사내 동반자 검색
        </label>
        <input
          id="employee"
          value={query}
          placeholder="이름 또는 부서"
          onChange={(event) => setQuery(event.target.value)}
          className="min-h-[46px] w-full rounded-[10px] border border-[#b9c7d7] bg-white px-3"
        />
        <div className="mt-1">
          {!query.trim() ? (
            <p className="my-1.5 text-xs text-muted">이름·부서로 사원을 검색하세요.</p>
          ) : employees.length ? (
            employees.map((employee) => (
              <button
                key={employee.id}
                type="button"
                onClick={() => {
                  patch((item) => {
                    if (
                      item.people.some(
                        (person) =>
                          person.name === employee.name && person.type === "사내",
                      )
                    ) {
                      return item;
                    }
                    return {
                      ...item,
                      purposeChecked: false,
                      people: [
                        ...item.people,
                        {
                          name: employee.name,
                          type: "사내",
                          detail: employee.department,
                        },
                      ],
                    };
                  });
                  setQuery("");
                }}
                className="flex w-full items-center justify-between border-b border-line px-2.5 py-2.5 text-left"
              >
                <span>
                  <b>{employee.name}</b> · {employee.department}
                </span>
                <span className="text-blue">추가</span>
              </button>
            ))
          ) : (
            <p className="text-xs text-muted">검색 결과가 없습니다.</p>
          )}
        </div>
        <label className="mt-3.5 mb-1.5 block text-[13px] font-bold" htmlFor="extName">
          외부 동반자 직접 입력
        </label>
        <input
          id="extName"
          value={extName}
          placeholder="이름"
          onChange={(event) => setExtName(event.target.value)}
          className="min-h-[46px] w-full rounded-[10px] border border-[#b9c7d7] bg-white px-3"
        />
        <div className="mt-1.5 flex gap-2">
          <input
            value={extOrg}
            placeholder="소속 (선택)"
            onChange={(event) => setExtOrg(event.target.value)}
            className="min-h-[46px] min-w-0 flex-1 rounded-[10px] border border-[#b9c7d7] bg-white px-3"
          />
          <button
            type="button"
            onClick={() => {
              const name = extName.trim();
              if (!name) {
                return;
              }
              patch((item) => ({
                ...item,
                purposeChecked: false,
                people: [
                  ...item.people,
                  { name, type: "외부", detail: extOrg.trim() },
                ],
              }));
              setExtName("");
              setExtOrg("");
            }}
            className="min-h-[38px] shrink-0 rounded-xl border border-[#a9b9cd] px-3 text-[13px] font-bold text-blue"
          >
            추가
          </button>
        </div>
        <div className="mt-2.5 flex flex-wrap gap-2">
          {receipt.people.map((person, index) => (
            <span
              key={`${person.name}-${index}`}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#e1eaf7] px-2 py-1.5 text-xs text-blue"
            >
              {person.name} · {person.detail || person.type} ({person.type})
              <button
                type="button"
                aria-label={`${person.name} 삭제`}
                onClick={() =>
                  patch((item) => ({
                    ...item,
                    purposeChecked: false,
                    people: item.people.filter((_, itemIndex) => itemIndex !== index),
                  }))
                }
                className="text-base"
              >
                ×
              </button>
            </span>
          ))}
        </div>
      </section>

      <div className="mt-2.5 flex items-center gap-3 rounded-xl border border-line bg-white p-3">
        <div className="flex h-[55px] w-[45px] shrink-0 items-center justify-center overflow-hidden rounded-md bg-[#e6edf5] text-xs text-muted">
          {receipt.file ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={receipt.file.url} alt="영수증" className="h-full w-full object-contain" />
          ) : (
            "영수증"
          )}
        </div>
        <div className="min-w-0 flex-1">
          <b className="block">{receipt.values.merchant || "거래처 미확인"}</b>
          <span className="text-xs text-muted">{receipt.values.date || "일자 미확인"}</span>
        </div>
        <b>{formatAmount(receipt.values.total)}</b>
      </div>

      <section className="mt-3.5 rounded-[18px] border border-[#c9d9ee] bg-[#e1eaf8] p-4">
        <div className="mb-1.5 text-xs font-bold text-blue">AI 분석</div>
        <h2 className="text-xl font-bold">{recommendation.title}</h2>
        <p className="mt-1.5 mb-3">{recommendation.question}</p>
        {recommendation.rows.map((row) => {
          const selected = receipt.account === row.account && receipt.sub === row.sub;
          return (
            <button
              key={`${row.account}-${row.sub}`}
              type="button"
              aria-pressed={selected}
              onClick={() => choosePurpose(row.account, row.sub)}
              className={`mt-2 flex w-full items-center gap-2.5 rounded-xl border bg-white p-3 text-left ${
                selected ? "border-2 border-blue bg-[#f3f7fd]" : "border-[#c5d3e4]"
              }`}
            >
              <span className="grid h-[22px] w-[22px] place-items-center rounded-full border border-[#8ba0bb] text-blue">
                {selected ? "✓" : ""}
              </span>
              <span>
                <b className="block">{row.title}</b>
                <small className="text-xs text-muted">{row.desc}</small>
              </span>
            </button>
          );
        })}
        <button
          type="button"
          onClick={() =>
            updateDraft((item) => ({ ...item, morePurposes: !item.morePurposes }))
          }
          className="mt-2 min-h-[38px] w-full rounded-xl border border-[#a9b9cd] px-3 text-[13px] font-bold text-blue"
        >
          {receipt.morePurposes ? "다른 목적 접기" : "다른 사용 목적 선택"}
        </button>
      </section>

      {receipt.morePurposes ? (
        <section className="mt-3.5 rounded-[18px] border border-[#dce4ed] bg-white/70 p-4">
          <h3 className="text-[15px] font-bold">사용 목적 찾기</h3>
          <input
            aria-label="사용 목적 또는 계정 검색"
            placeholder="예: 택시, 중식대, 사무용품"
            value={receipt.purposeQuery}
            onChange={(event) =>
              updateDraft((item) => ({ ...item, purposeQuery: event.target.value }))
            }
            className="mt-3 min-h-[46px] w-full rounded-[10px] border border-[#b9c7d7] bg-white px-3"
          />
          <div>
            {purposeMatches.length ? (
              purposeMatches.map((pair) => (
                <div
                  key={`${pair.account}-${pair.sub}`}
                  className="flex items-center gap-2 border-b border-line py-1"
                >
                  <button
                    type="button"
                    onClick={() => choosePurpose(pair.account, pair.sub)}
                    className={`flex-1 rounded-lg px-2.5 py-2.5 text-left ${
                      receipt.account === pair.account && receipt.sub === pair.sub
                        ? "bg-[#e1eaf8] text-blue"
                        : ""
                    }`}
                  >
                    <b className="block">{pair.guide.easy}</b>
                    <small className="text-xs text-muted">
                      {pair.sub ? `${pair.account} › ${pair.sub}` : pair.account}
                    </small>
                  </button>
                  <HelpButton
                    label="계정"
                    onClick={() => openAccountHelp(pair.account, pair.sub)}
                  />
                </div>
              ))
            ) : (
              <p className="mt-2 text-xs text-muted">
                검색 결과가 없습니다. 사용 목적을 다른 표현으로 검색해 보세요.
              </p>
            )}
          </div>
          <label className="mt-3.5 mb-1.5 block text-[13px] font-bold" htmlFor="purposeText">
            추천을 위해 사용 목적 설명 (선택)
          </label>
          <input
            id="purposeText"
            placeholder="예: 고객사 방문 후 점심 식사"
            value={receipt.purposeText}
            onChange={(event) =>
              patch((item) => ({
                ...item,
                purposeText: event.target.value,
                purposeChecked: false,
              }))
            }
            className="min-h-[46px] w-full rounded-[10px] border border-[#b9c7d7] bg-white px-3"
          />
        </section>
      ) : null}

      <section className="mt-3.5 rounded-[18px] border border-[#dce4ed] bg-white/70 p-4">
        <div className="flex items-center justify-between">
          <h3 className="text-[15px] font-bold">계정과목 및 세부계정</h3>
          <span className="rounded bg-[#e4ecf8] px-1.5 py-0.5 text-[11px] font-bold text-blue">
            필수
          </span>
        </div>
        <label className="mt-3.5 mb-1.5 flex items-center gap-1 text-[13px] font-bold" htmlFor="account">
          계정과목
          <HelpButton
            label="계정과목"
            onClick={() =>
              setHelp({ title: fieldHelp.account[0], body: <p>{fieldHelp.account[1]}</p> })
            }
          />
          <span className="text-blue">*</span>
        </label>
        <select
          id="account"
          value={receipt.account}
          onChange={(event) =>
            patch((item) => ({
              ...item,
              account: event.target.value,
              sub: "",
              purposeChecked: false,
            }))
          }
          className="min-h-[46px] w-full rounded-[10px] border border-[#b9c7d7] bg-white px-3"
        >
          <option value="">사용 목적을 선택해 주세요</option>
          {categories.map((category) => (
            <option key={category.account}>{category.account}</option>
          ))}
        </select>
        <label className="mt-3.5 mb-1.5 flex items-center gap-1 text-[13px] font-bold" htmlFor="sub">
          세부계정
          <HelpButton
            label="세부계정"
            onClick={() => setHelp({ title: fieldHelp.sub[0], body: <p>{fieldHelp.sub[1]}</p> })}
          />
          {requiresSub ? <span className="text-blue">*</span> : null}
        </label>
        <select
          id="sub"
          value={receipt.sub}
          disabled={!selectedCategory || !requiresSub}
          onChange={(event) =>
            patch((item) => ({
              ...item,
              sub: event.target.value,
              purposeChecked: false,
            }))
          }
          className="min-h-[46px] w-full rounded-[10px] border border-[#b9c7d7] bg-white px-3 disabled:bg-[#eef2f6]"
        >
          <option value="">{requiresSub ? "세부계정 선택" : "세부계정 없음"}</option>
          {subs.map((sub) => (
            <option key={sub.name}>{sub.name}</option>
          ))}
        </select>
        {guide ? (
          <div className="my-3 rounded-[7px] border-l-[3px] border-blue bg-[#e7edf7] px-3 py-2.5 text-xs text-[#27446e]">
            <div className="flex items-center justify-between">
              <b>{guide.easy}</b>
              <HelpButton
                label="선택한 세부계정"
                onClick={() => openAccountHelp(receipt.account, receipt.sub)}
              />
            </div>
            <p className="mt-1">{guide.short}</p>
          </div>
        ) : null}
        {receipt.people.some((person) => person.type === "외부") &&
        receipt.account.includes("복리후생비") ? (
          <div className="my-3 rounded-[7px] border-l-[3px] border-[#ac7600] bg-[#fff1d5] px-3 py-2.5 text-xs text-warn">
            외부 동반자가 등록되어 있습니다. 거래처 관련 지출인지 한 번 더 확인하세요. 실제
            사용 목적에 따라 기존 계정을 유지하거나 변경할 수 있습니다.
          </div>
        ) : null}
        <button
          type="button"
          onClick={() =>
            updateDraft((item) => ({ ...item, morePurposes: !item.morePurposes }))
          }
          className="min-h-[38px] w-full rounded-xl border border-[#a9b9cd] px-3 text-[13px] font-bold text-blue"
        >
          계정과목 및 세부계정 직접 변경
        </button>
        <label className="mt-3 flex items-start gap-2 rounded-[10px] border border-[#c7d5e9] bg-[#e5edf8] p-3 text-[13px] font-semibold">
          <input
            type="checkbox"
            className="mt-0.5"
            checked={receipt.purposeChecked}
            onChange={(event) =>
              updateDraft((item) => ({
                ...item,
                purposeChecked:
                  event.target.checked &&
                  Boolean(item.account && (!requiresSub || item.sub)),
                useChecked: false,
                final: false,
              }))
            }
          />
          {requiresSub
            ? "선택된 계정과목 및 세부계정을 확인했습니다."
            : "선택된 계정과목을 확인했습니다."}
        </label>
      </section>

      <section className="mt-3.5 rounded-[18px] border border-[#dce4ed] bg-white/70 p-4">
        <h3 className="text-[15px] font-bold">프로젝트</h3>
        <label className="mt-3.5 mb-1.5 block text-[13px] font-bold" htmlFor="project">
          프로젝트 <span className="text-blue">*</span>
        </label>
        <select
          id="project"
          value={receipt.project}
          onChange={(event) =>
            patch((item) => ({ ...item, project: event.target.value }))
          }
          className="min-h-[46px] w-full rounded-[10px] border border-[#b9c7d7] bg-white px-3"
        >
          <option value="">프로젝트 선택</option>
          {projects.map((project) => (
            <option key={project.id}>{project.name}</option>
          ))}
        </select>
      </section>

      <section className="mt-3.5 rounded-[18px] border border-[#dce4ed] bg-white/70 p-4">
        <h3 className="flex items-center gap-1 text-[15px] font-bold">
          비고사항
          <HelpButton
            label="비고사항"
            onClick={() =>
              setHelp({ title: fieldHelp.notes[0], body: <p>{fieldHelp.notes[1]}</p> })
            }
          />
        </h3>
        {receipt.aiNote ? (
          <div className="my-3 rounded-[7px] border-l-[3px] border-blue bg-[#e7edf7] px-3 py-2.5 text-xs text-[#27446e]">
            <b>AI 손글씨 추출 초안</b>
            <br />
            {receipt.aiNote}
          </div>
        ) : (
          <p className="mt-2 text-xs text-muted">
            손글씨 인식 결과가 없으면 직접 입력할 수 있습니다.
          </p>
        )}
        <label className="mt-3.5 mb-1.5 block text-[13px] font-bold" htmlFor="note">
          비고 (선택)
        </label>
        <textarea
          id="note"
          value={receipt.note}
          placeholder="영수증 메모, 사용 상황 등을 입력하세요."
          onChange={(event) =>
            patch((item) => ({
              ...item,
              note: event.target.value,
              noteChecked: false,
            }))
          }
          className="min-h-[74px] w-full rounded-[10px] border border-[#b9c7d7] bg-white px-3 py-2.5"
        />
        {receipt.aiNote ? (
          <label className="mt-3 flex items-start gap-2 rounded-[10px] border border-[#c7d5e9] bg-[#e5edf8] p-3 text-[13px] font-semibold">
            <input
              type="checkbox"
              className="mt-0.5"
              checked={receipt.noteChecked}
              onChange={(event) =>
                patch((item) => ({ ...item, noteChecked: event.target.checked }))
              }
            />
            AI가 읽은 손글씨 비고사항을 확인했습니다.
          </label>
        ) : null}
      </section>

      <section className="mt-3.5 rounded-[18px] border border-[#dce4ed] bg-white/70 p-4">
        <div className="flex items-center justify-between">
          <h3 className="text-[15px] font-bold">추가 지출 증빙</h3>
          <span
            className={`rounded px-1.5 py-0.5 text-[11px] font-bold ${
              needsEvidence ? "bg-[#fff0cc] text-warn" : "bg-[#e1e7ee] text-[#536274]"
            }`}
          >
            {needsEvidence ? "필수" : "해당 여부 확인"}
          </span>
        </div>
        <div className="mt-3 rounded-[7px] border border-[#b4c7e2] border-l-4 border-l-blue bg-[#e1eaf8] p-3.5 text-[13px] text-[#233149]">
          <h3 className="mb-1.5 font-bold text-blue">추가 증빙 제출 조건 안내</h3>
          <b>아래에 해당하는지 먼저 확인해 주세요.</b>
          <ul className="my-2 list-disc pl-4">
            {evidenceGuide.map(([condition, docs]) => (
              <li key={condition} className="my-1.5 font-semibold">
                {condition}
                <small className="mt-0.5 block text-[11px] font-normal text-muted">
                  예: {docs}
                </small>
              </li>
            ))}
          </ul>
          <p className="text-xs text-muted">세부 필수 제출 기준은 회사의 재무 규정을 따릅니다.</p>
        </div>
        {rule ? (
          <div
            className={`my-3 rounded-[7px] border-l-[3px] px-3 py-2.5 text-xs ${
              forcedEvidence
                ? "border-[#ac7600] bg-[#fff1d5] text-warn"
                : "border-blue bg-[#e7edf7] text-[#27446e]"
            }`}
          >
            <b>AI 증빙 유형 판단 · {receipt.doc}</b>
            <p className="mt-1">{rule.reason}</p>
            <p className="mt-1.5">
              <b>첨부할 자료:</b> {rule.docs}
            </p>
          </div>
        ) : null}
        {missing.length ? (
          <div className="my-3 rounded-[7px] border-l-[3px] border-[#ac7600] bg-[#fff1d5] px-3 py-2.5 text-xs text-warn">
            <b>원본 정보 확인 필요</b>
            <p className="mt-1">
              {missing.join(", ")} 항목이 확인되지 않았습니다. 영수증 재발급 또는 추가 결제
              증빙이 필요한지 확인하세요.
            </p>
          </div>
        ) : null}
        {forcedEvidence ? (
          <div className="my-3 rounded-[7px] border-l-[3px] border-[#ac7600] bg-[#fff1d5] px-3 py-2.5 text-xs text-warn">
            <b>추가 증빙 제출 대상 · 해당 있음</b>
            <p className="mt-1">등록한 서류 유형에 따라 추가 증빙을 첨부해 주세요.</p>
          </div>
        ) : (
          <>
            <p className="mt-3 font-bold">추가 증빙 제출 대상에 해당하시나요?</p>
            <div className="my-2.5 flex gap-1.5">
              {(["yes", "no"] as const).map((choice) => (
                <button
                  key={choice}
                  type="button"
                  onClick={() => {
                    if (choice === "no" && receipt.evidence.length) {
                      if (
                        !window.confirm(
                          "이미 첨부한 추가 증빙을 삭제하고 해당 없음으로 변경할까요?",
                        )
                      ) {
                        return;
                      }
                    }
                    patch((item) => ({
                      ...item,
                      evidenceChoice: choice,
                      evidence: choice === "no" ? [] : item.evidence,
                    }));
                  }}
                  className={`flex-1 rounded-[10px] px-2 py-3 text-[13px] font-semibold ${
                    receipt.evidenceChoice === choice
                      ? "border-2 border-blue bg-[#e4edf9] text-blue"
                      : "border border-[#aab9cc] bg-[#f6f8fb] text-[#43556d]"
                  }`}
                >
                  {choice === "yes" ? "해당 있음" : "해당 없음"}
                </button>
              ))}
            </div>
          </>
        )}
        {needsEvidence ? (
          <EvidenceAttach receipt={receipt} onChange={patch} />
        ) : receipt.evidenceChoice === "no" ? (
          <div className="my-3 rounded-[7px] border-l-[3px] border-green bg-[#e3f0e7] px-3 py-2.5 text-xs text-green">
            추가 증빙 제출 대상이 아닙니다.
          </div>
        ) : null}
      </section>

      <label className="mt-3 flex items-start gap-2 rounded-[10px] border border-[#c7d5e9] bg-[#e5edf8] p-3 text-[13px] font-semibold">
        <input
          type="checkbox"
          className="mt-0.5"
          checked={receipt.useChecked}
          onChange={(event) =>
            updateDraft((item) => ({
              ...item,
              useChecked: event.target.checked,
              final: false,
            }))
          }
        />
        사용 목적, 프로젝트, 동반 인원 및 추가 증빙 여부를 확인했습니다.
      </label>

      <HelpDialog open={Boolean(help)} title={help?.title ?? ""} onClose={() => setHelp(null)}>
        {help?.body}
      </HelpDialog>
    </AppScreen>
  );
}

function EvidenceAttach({
  receipt,
  onChange,
}: {
  receipt: ReceiptDraft;
  onChange: (updater: (item: ReceiptDraft) => ReceiptDraft) => void;
}) {
  return (
    <>
      <div className="mt-3.5 flex items-center justify-between">
        <b>추가 증빙 첨부</b>
        <span className="rounded bg-[#fff0cc] px-1.5 py-0.5 text-[11px] font-bold text-warn">
          필수 · {receipt.evidence.length}개
        </span>
      </div>
      <p className="mt-1 text-xs text-muted">동일 거래의 증빙을 사진 또는 PDF로 첨부하세요.</p>
      <div className="mt-3 flex gap-2">
        <label className="min-h-[38px] cursor-pointer rounded-xl border border-[#a9b9cd] px-3 py-2 text-[13px] font-bold text-blue">
          증빙 촬영
          <input
            type="file"
            accept="image/*"
            capture="environment"
            hidden
            onChange={(event) => {
              const files = Array.from(event.target.files ?? []).map(fileFromInput);
              onChange((item) => ({ ...item, evidence: [...item.evidence, ...files] }));
              event.target.value = "";
            }}
          />
        </label>
        <label className="min-h-[38px] cursor-pointer rounded-xl border border-[#a9b9cd] px-3 py-2 text-[13px] font-bold text-blue">
          사진·PDF
          <input
            type="file"
            accept="image/*,application/pdf"
            multiple
            hidden
            onChange={(event) => {
              const files = Array.from(event.target.files ?? []).map(fileFromInput);
              onChange((item) => ({ ...item, evidence: [...item.evidence, ...files] }));
              event.target.value = "";
            }}
          />
        </label>
      </div>
      {receipt.evidence.map((file, index) => (
        <div
          key={`${file.name}-${index}`}
          className="mt-2.5 flex items-center gap-3 rounded-xl border border-line bg-white p-3"
        >
          <div className="min-w-0 flex-1">
            <b className="block break-all">{file.name}</b>
            <span className="text-xs text-muted">동일 거래의 추가 증빙</span>
          </div>
          <button
            type="button"
            onClick={() =>
              onChange((item) => ({
                ...item,
                evidence: item.evidence.filter((_, itemIndex) => itemIndex !== index),
              }))
            }
            className="text-xs text-red"
          >
            삭제
          </button>
        </div>
      ))}
      {receipt.evidence.length ? (
        <div className="my-3 rounded-[7px] border-l-[3px] border-green bg-[#e3f0e7] px-3 py-2.5 text-xs text-green">
          추가 증빙 {receipt.evidence.length}개를 첨부했습니다.
        </div>
      ) : (
        <p className="mt-2 text-xs text-red">
          필수 증빙을 1개 이상 첨부해야 다음 단계로 진행할 수 있습니다.
        </p>
      )}
    </>
  );
}
