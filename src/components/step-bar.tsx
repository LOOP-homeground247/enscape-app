const steps = ["촬영", "항목 확인", "사용 정보", "제출 확인"];

export function StepBar({ current }: { current: number }) {
  return (
    <div className="mb-[18px] flex gap-1.5">
      {steps.map((step, index) => (
        <div
          key={step}
          className={`flex-1 text-[11px] whitespace-nowrap ${
            index <= current ? "font-bold text-blue" : "text-muted"
          }`}
        >
          <span
            className={`mb-1.5 block h-1 rounded ${
              index <= current ? "bg-blue" : "bg-[#cfd9e5]"
            }`}
          />
          {index + 1}. {step}
        </div>
      ))}
    </div>
  );
}
