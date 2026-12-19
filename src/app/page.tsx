import { PwaStatus } from "@/components/pwa-status";
import { site } from "@/lib/site";

const stack = ["Next.js", "TypeScript", "Tailwind CSS", "PWA"];

export default function Home() {
  return (
    <main className="mx-auto flex w-full max-w-md flex-1 flex-col justify-center gap-8 px-6 py-16">
      <header className="flex flex-col gap-3">
        <p className="font-mono text-xs uppercase tracking-widest text-zinc-500 dark:text-zinc-400">
          Test Page
        </p>
        <h1 className="text-3xl font-semibold tracking-tight">{site.name}</h1>
        <p className="text-zinc-600 dark:text-zinc-400">
          초기 세팅이 정상적으로 동작하는지 확인하는 테스트 페이지입니다.
        </p>
      </header>

      <ul className="flex flex-wrap gap-2">
        {stack.map((item) => (
          <li
            key={item}
            className="rounded-full bg-zinc-100 px-3 py-1 text-xs font-medium text-zinc-700 dark:bg-zinc-900 dark:text-zinc-300"
          >
            {item}
          </li>
        ))}
      </ul>

      <PwaStatus />
    </main>
  );
}
