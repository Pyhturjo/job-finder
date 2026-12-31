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
      <h1 className="text-3xl font-semibold tracking-tight">{title}</h1>
      {intro && <div className="mt-2 max-w-2xl text-muted">{intro}</div>}
      <div className="mt-6">{children}</div>
    </main>
  );
}
