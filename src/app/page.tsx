import { AppScreen } from "@/components/app-screen";

export default function Home() {
  return (
    <AppScreen>
      <div className="mt-1.5 mb-[19px]">
        <h1 className="text-2xl font-bold tracking-[-0.8px]">내 영수증</h1>
        <p className="mt-[7px] text-[13px] text-muted">
          영수증을 등록하고 제출 상태를 확인하세요.
        </p>
      </div>
    </AppScreen>
  );
}
