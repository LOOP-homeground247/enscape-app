"use client";

import type { ButtonHTMLAttributes, ReactNode } from "react";
import Link from "next/link";
import { useAuth } from "@/components/auth/auth-provider";
import { site } from "@/lib/site";

type AppScreenProps = {
  children: ReactNode;
  footer?: ReactNode;
  backHref?: string;
  onBack?: () => void;
  progress?: string;
};

export function AppScreen({
  children,
  footer,
  backHref,
  onBack,
  progress,
}: AppScreenProps) {
  const showBack = Boolean(backHref || onBack);
  const { user } = useAuth();
  const headerLabel =
    progress ?? (user ? `${user.role} · ${user.name}` : "");

  return (
    <div className="flex min-h-dvh justify-center bg-[#e0e6ee] md:items-start md:py-6">
      <section className="relative flex h-dvh w-full max-w-[420px] flex-col overflow-hidden bg-bg md:h-[min(890px,calc(100dvh-48px))] md:rounded-[24px] md:border md:border-[#b8c5d6] md:shadow-[0_12px_40px_#24395018]">
        <header className="flex min-h-[65px] items-center gap-3 border-b border-line px-[19px] py-4">
          {showBack ? (
            onBack ? (
              <button
                type="button"
                aria-label="뒤로"
                onClick={onBack}
                className="min-h-[34px] min-w-8 bg-transparent text-[22px] text-blue"
              >
                ‹
              </button>
            ) : (
              <Link
                href={backHref ?? "/"}
                aria-label="뒤로"
                className="inline-flex min-h-[34px] min-w-8 items-center text-[22px] text-blue"
              >
                ‹
              </Link>
            )
          ) : null}
          <span className="text-[20px] font-extrabold tracking-[-1px] text-blue">
            {site.name}
          </span>
          <span className="ml-auto text-xs text-muted">{headerLabel}</span>
        </header>
        <main className="min-h-0 flex-1 overflow-auto px-5 py-5">{children}</main>
        {footer ? (
          <footer className="flex shrink-0 gap-2 border-t border-line px-5 pt-3 pb-[max(18px,env(safe-area-inset-bottom))]">
            {footer}
          </footer>
        ) : null}
      </section>
    </div>
  );
}

export function PrimaryButton({
  children,
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement>) {
  return (
    <button
      type="button"
      className="min-h-[52px] flex-1 rounded-xl bg-blue px-4 py-2.5 font-bold text-white"
      {...props}
    >
      {children}
    </button>
  );
}

export function SecondaryButton({
  children,
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement>) {
  return (
    <button
      type="button"
      className="min-h-[52px] flex-1 rounded-xl border border-[#a9b9cd] bg-transparent px-4 py-2.5 font-bold text-blue"
      {...props}
    >
      {children}
    </button>
  );
}
