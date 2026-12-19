import type { InputHTMLAttributes, SelectHTMLAttributes } from "react";

const fieldClass =
  "min-h-[46px] w-full rounded-[10px] border border-[#b9c7d7] bg-white px-3";

export function AuthField({
  id,
  label,
  ...props
}: InputHTMLAttributes<HTMLInputElement> & { id: string; label: string }) {
  return (
    <div className="mt-3.5">
      <label className="mb-1.5 block text-[13px] font-bold" htmlFor={id}>
        {label}
      </label>
      <input id={id} className={fieldClass} {...props} />
    </div>
  );
}

export function AuthSelect({
  id,
  label,
  children,
  ...props
}: SelectHTMLAttributes<HTMLSelectElement> & { id: string; label: string }) {
  return (
    <div className="mt-3.5">
      <label className="mb-1.5 block text-[13px] font-bold" htmlFor={id}>
        {label}
      </label>
      <select id={id} className={fieldClass} {...props}>
        {children}
      </select>
    </div>
  );
}
