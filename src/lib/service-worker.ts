/// <reference lib="webworker" />

// 최소 구성의 서비스 워커입니다. 캐싱(오프라인 지원)이나 푸시 처리는 아직 없습니다.
declare const self: ServiceWorkerGlobalScope;

self.addEventListener("install", () => {
  // 새 버전이 대기 없이 바로 활성화되도록 합니다.
  self.skipWaiting();
});

self.addEventListener("activate", (event) => {
  // 이미 열려 있는 탭도 즉시 이 서비스 워커가 제어하도록 합니다.
  event.waitUntil(self.clients.claim());
});

export {};
