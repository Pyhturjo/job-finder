import type { ReactNode } from "react";

export function PageFrame({
  title,
  intro,
  children,
}: {
  title: string;
  intro?: ReactNode;
  children: ReactNode;
}) {
  return (
    <main className="mx-auto max-w-6xl px-4 pt-8 pb-12">
      <div className="flex flex-col items-start gap-3 md:flex-row md:gap-6">
        <h1 className="rounded-lg bg-brand px-3 py-1 text-2xl font-bold text-white md:shrink-0 md:text-3xl md:not-only:max-w-[50%]">
          {title}
        </h1>
        {intro && <div className="max-w-2xl md:pt-1">{intro}</div>}
      </div>
      <div className="mt-6">{children}</div>
    </main>
  );
}
