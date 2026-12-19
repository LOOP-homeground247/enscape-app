"use client";

import { useEffect, useState, useSyncExternalStore } from "react";

const STANDALONE_QUERY = "(display-mode: standalone)";

function subscribeToNothing() {
  return () => {};
}

function subscribeToOnline(onChange: () => void) {
  window.addEventListener("online", onChange);
  window.addEventListener("offline", onChange);
  return () => {
    window.removeEventListener("online", onChange);
    window.removeEventListener("offline", onChange);
  };
}

function subscribeToStandalone(onChange: () => void) {
  const query = window.matchMedia(STANDALONE_QUERY);
  query.addEventListener("change", onChange);
  return () => query.removeEventListener("change", onChange);
}

export function PwaStatus() {
  const isSupported = useSyncExternalStore(
    subscribeToNothing,
    () => "serviceWorker" in navigator,
    () => true,
  );
  const isOnline = useSyncExternalStore(
    subscribeToOnline,
    () => navigator.onLine,
    () => true,
  );
  const isStandalone = useSyncExternalStore(
    subscribeToStandalone,
    () => window.matchMedia(STANDALONE_QUERY).matches,
    () => false,
  );
  const [isWorkerActive, setIsWorkerActive] = useState(false);

  useEffect(() => {
    if (!("serviceWorker" in navigator)) {
      return;
    }

    let ignore = false;
    navigator.serviceWorker.ready.then(() => {
      if (!ignore) {
        setIsWorkerActive(true);
      }
    });
    return () => {
      ignore = true;
    };
  }, []);

  const worker = !isSupported
    ? { label: "지원 안 됨 (HTTPS 또는 localhost 필요)", ok: false }
    : isWorkerActive
      ? { label: "활성", ok: true }
      : { label: "등록 대기 중", ok: false };

  const rows = [
    { name: "서비스 워커", ...worker },
    {
      name: "표시 모드",
      label: isStandalone ? "설치된 앱 (standalone)" : "브라우저",
      ok: isStandalone,
    },
    {
      name: "네트워크",
      label: isOnline ? "온라인" : "오프라인",
      ok: isOnline,
    },
  ];

  return (
    <dl className="divide-y divide-zinc-200 rounded-xl border border-zinc-200 dark:divide-zinc-800 dark:border-zinc-800">
      {rows.map((row) => (
        <div
          key={row.name}
          className="flex items-center justify-between gap-4 px-4 py-3 text-sm"
        >
          <dt className="text-zinc-500 dark:text-zinc-400">{row.name}</dt>
          <dd className="flex items-center gap-2 font-medium">
            <span
              aria-hidden
              className={`size-2 rounded-full ${
                row.ok ? "bg-emerald-500" : "bg-zinc-300 dark:bg-zinc-600"
              }`}
            />
            {row.label}
          </dd>
        </div>
      ))}
    </dl>
  );
}
