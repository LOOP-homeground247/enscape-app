"use client";

import { useEffect, type ReactNode } from "react";

type HelpDialogProps = {
  open: boolean;
  title: string;
  children: ReactNode;
  onClose: () => void;
};

export function HelpDialog({ open, title, children, onClose }: HelpDialogProps) {
  useEffect(() => {
    if (!open) {
      return;
    }
    function onKey(event: KeyboardEvent) {
      if (event.key === "Escape") {
        onClose();
      }
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose, open]);

  if (!open) {
    return null;
  }

  return (
    <div
      className="absolute inset-0 z-10 flex items-center justify-center bg-[#1b223066] p-6"
      role="dialog"
      aria-modal="true"
      aria-labelledby="help-title"
    >
      <div className="max-h-[85%] w-full max-w-[350px] overflow-auto rounded-[18px] bg-white p-5 shadow-[0_6px_24px_#15283c30]">
        <h2 id="help-title" className="text-[19px] font-bold tracking-[-0.5px]">
          {title}
        </h2>
        <div className="my-3 text-[#43536a]">{children}</div>
        <button
          type="button"
          onClick={onClose}
          className="min-h-[52px] w-full rounded-xl bg-blue px-4 font-bold text-white"
        >
          확인
        </button>
      </div>
    </div>
  );
}

export function HelpButton({
  label,
  onClick,
}: {
  label: string;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      aria-label={`${label} 설명`}
      onClick={onClick}
      className="grid h-[21px] w-[21px] place-items-center rounded-full bg-[#e0e7f0] text-xs font-extrabold text-[#34516f]"
    >
      ?
    </button>
  );
}
