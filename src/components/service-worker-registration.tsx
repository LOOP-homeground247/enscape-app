"use client";

import { useEffect } from "react";

export function ServiceWorkerRegistration() {
  useEffect(() => {
    if (!("serviceWorker" in navigator)) {
      return;
    }

    // Turbopack이 이 호출을 보고 서비스 워커 소스를 직접 번들링합니다.
    // 경로는 반드시 정적인 상대 경로여야 합니다.
    navigator.serviceWorker
      .register(new URL("../lib/service-worker.ts", import.meta.url), {
        scope: "/",
        updateViaCache: "none",
      })
      .catch((error: unknown) => {
        console.error("서비스 워커 등록에 실패했습니다.", error);
      });
  }, []);

  return null;
}
