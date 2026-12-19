"use client";

import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import {
  AppScreen,
  PrimaryButton,
} from "@/components/app-screen";
import { useRegister } from "@/components/register/register-provider";
import { StepBar } from "@/components/step-bar";

export function CaptureScreen() {
  const router = useRouter();
  const {
    queue,
    models,
    selectedModel,
    recognizing,
    addFiles,
    removeFile,
    reset,
    setCurrent,
    setSelectedModel,
    recognizeCurrent,
  } = useRegister();
  const cameraRef = useRef<HTMLInputElement>(null);
  const galleryRef = useRef<HTMLInputElement>(null);
  const [starting, setStarting] = useState(false);
  const busy = starting || recognizing;
  const selected = models.find((model) => model.id === selectedModel);

  function goBack() {
    if (busy) {
      return;
    }
    if (
      queue.length &&
      !window.confirm("등록을 취소할까요? 현재 등록 중인 사진이 삭제됩니다.")
    ) {
      return;
    }
    reset();
    router.push("/");
  }

  async function startAutoFill() {
    if (!queue.length || busy) {
      return;
    }
    setStarting(true);
    setCurrent(0);
    try {
      await recognizeCurrent();
      router.push("/register/fields");
    } finally {
      setStarting(false);
    }
  }

  return (
    <AppScreen
      onBack={goBack}
      footer={
        <PrimaryButton disabled={!queue.length || busy} onClick={() => void startAutoFill()}>
          {busy ? "영수증 읽는 중..." : `AI 자동 입력 · ${queue.length}건`}
        </PrimaryButton>
      }
    >
      <StepBar current={0} />
      <div className="mt-1.5 mb-[19px]">
        <h1 className="text-2xl font-bold tracking-[-0.8px]">영수증을 등록하세요</h1>
        <p className="mt-[7px] text-[13px] text-muted">
          거래별 영수증을 촬영하거나 사진을 선택하세요.
        </p>
      </div>

      <div className="rounded-[15px] border-[1.5px] border-dashed border-[#98abc3] bg-[#f5f8fc] px-3.5 py-[22px] text-center">
        <svg
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.6"
          className="mx-auto mb-2 h-[38px] w-[38px] text-blue"
          aria-hidden
        >
          <rect x="2" y="6" width="20" height="15" rx="2" />
          <path d="M7 6l2-3h6l2 3" />
          <circle cx="12" cy="13" r="4" />
        </svg>
        <h3 className="text-[15px] font-bold">영수증 원본</h3>
        <p className="mt-2 mb-3 text-xs text-muted">
          영수증 네 모서리와 글씨가 선명하게 보이도록 촬영해 주세요.
          <br />
          여러 거래는 한 장씩 촬영하거나 각각의 사진을 선택하세요.
        </p>
        <div className="flex justify-center gap-2">
          <button
            type="button"
            onClick={() => cameraRef.current?.click()}
            disabled={busy}
            className="min-h-[38px] rounded-xl bg-blue px-3 py-2 text-[13px] font-bold text-white disabled:opacity-50"
          >
            사진 촬영
          </button>
          <button
            type="button"
            onClick={() => galleryRef.current?.click()}
            disabled={busy}
            className="min-h-[38px] rounded-xl border border-[#a9b9cd] px-3 py-2 text-[13px] font-bold text-blue disabled:opacity-50"
          >
            앨범 선택
          </button>
        </div>
      </div>

      <div className="mt-3.5 rounded-[18px] border border-[#dce4ed] bg-white/70 p-4">
        <div className="flex items-center justify-between">
          <h3 className="text-[15px] font-bold">등록할 영수증</h3>
          <span className="rounded bg-[#e4ecf8] px-1.5 py-0.5 text-[11px] font-bold text-blue">
            {queue.length}건
          </span>
        </div>
        {queue.length ? (
          queue.map((item, index) => (
            <div
              key={item.id}
              className="mt-2.5 flex items-center gap-3 rounded-xl border border-line bg-white p-3"
            >
              <div className="flex h-[72px] w-14 shrink-0 items-center justify-center overflow-hidden rounded-md bg-[#e6edf5] text-xs text-muted">
                {item.file ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={item.file.url}
                    alt=""
                    className="h-full w-full object-contain"
                  />
                ) : (
                  "영수증"
                )}
              </div>
              <div className="min-w-0 flex-1">
                <b className="block break-all">{item.file?.name}</b>
                <span className="text-xs text-muted">개별 거래 {index + 1}</span>
              </div>
              <button
                type="button"
                onClick={() => removeFile(index)}
                disabled={busy}
                className="min-h-[35px] text-xs text-red disabled:opacity-50"
              >
                삭제
              </button>
            </div>
          ))
        ) : (
          <div className="px-3 py-4 text-center text-muted">사진을 추가해 주세요.</div>
        )}
      </div>

      <fieldset className="mt-3.5 rounded-[18px] border border-[#dce4ed] bg-white/70 p-4" disabled={busy}>
        <legend className="px-1 text-[15px] font-bold">인식 모델</legend>
        <p className="mt-1 text-xs text-muted">
          영수증을 읽을 AI를 고르세요. 결과는 다음 화면에서 원본과 비교해 확인합니다.
        </p>
        <div className="mt-3 grid gap-2">
          {models.length ? (
            models.map((model) => {
              const active = model.id === selectedModel;
              return (
                <label
                  key={model.id}
                  className={`flex cursor-pointer gap-3 rounded-xl border p-3 ${
                    active
                      ? "border-blue bg-[#eef3fb]"
                      : "border-line bg-white"
                  } ${model.configured ? "" : "cursor-not-allowed opacity-55"}`}
                >
                  <input
                    type="radio"
                    name="ocr-model"
                    className="mt-1"
                    checked={active}
                    disabled={!model.configured || busy}
                    onChange={() => setSelectedModel(model.id)}
                  />
                  <span className="min-w-0">
                    <b className="block text-[14px]">{model.name}</b>
                    <span className="text-[11px] font-bold text-blue">{model.provider}</span>
                    <span className="mt-1 block text-xs text-muted">{model.description}</span>
                    {model.configured ? null : (
                      <span className="mt-1 block text-xs text-warn">지금은 사용할 수 없습니다.</span>
                    )}
                  </span>
                </label>
              );
            })
          ) : (
            <p className="text-xs text-muted">모델 목록을 불러오는 중이거나 확인할 수 없습니다.</p>
          )}
        </div>
        {selected?.id === "qwen-3.5-27b" ? (
          <p className="mt-2 text-xs text-warn">사내 LLM은 enscape24 Wi-Fi에서만 동작합니다.</p>
        ) : null}
      </fieldset>

      <div className="my-3 rounded-[7px] border-l-[3px] border-blue bg-[#e7edf7] px-3 py-2.5 text-xs leading-relaxed text-[#27446e]">
        영수증 정보는 자동 입력 대상입니다. 인식 결과를 원본과 비교해 각각 확인해 주세요.
        카드번호는 등록 항목에서 제외됩니다.
      </div>

      {busy ? (
        <div className="mb-3 rounded-[7px] border-l-[3px] border-blue bg-[#e7edf7] px-3 py-2.5 text-xs leading-relaxed text-[#27446e]">
          {selected ? `${selected.name}로 ` : ""}영수증을 읽고 있습니다. 잠시만 기다려 주세요.
        </div>
      ) : null}

      <input
        ref={cameraRef}
        type="file"
        accept="image/*"
        capture="environment"
        hidden
        onChange={(event) => {
          addFiles(event.target.files);
          event.target.value = "";
        }}
      />
      <input
        ref={galleryRef}
        type="file"
        accept="image/*"
        multiple
        hidden
        onChange={(event) => {
          addFiles(event.target.files);
          event.target.value = "";
        }}
      />
    </AppScreen>
  );
}
