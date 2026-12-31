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
    <main className="mx-auto max-w-5xl px-4 py-8">
      <h1 className="text-2xl font-bold">{title}</h1>
      {intro && <div className="mt-2 max-w-2xl text-slate-700">{intro}</div>}
      <div className="mt-6">{children}</div>
    </main>
  );
}
