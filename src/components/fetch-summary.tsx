import type { FetchResult } from "@/server/fetch-jobs";

export function FetchSummary({ results }: { results: FetchResult[] }) {
  const sum = (field: "found" | "new" | "updated" | "skipped" | "outsideGermany" | "waiting") =>
    results.reduce((total, result) => total + result[field], 0);
  const failed = results.filter((result) => result.error);
  const rows: [string, number][] = [
    ["Jobs read", sum("found")],
    ["New jobs saved", sum("new")],
    ["Already saved, now up to date", sum("updated")],
    ["Left out: outside Germany", sum("outsideGermany")],
    ["Left out: could not be read", sum("skipped") - sum("outsideGermany")],
  ];

  const waiting = sum("waiting");
  const hasAdzuna = results.some((result) => result.name === "Adzuna");

  return (
    <div>
      {failed.length > 0 && (
        <div role="alert" className="mb-3 text-red-700">
          <p>These sources had a problem. The others are not affected.</p>
          <ul className="mt-1 list-disc pl-5 text-sm">
            {failed.map((result) => (
              <li key={result.name}>
                {result.name}: {result.error}
              </li>
            ))}
          </ul>
        </div>
      )}
      <dl className="max-w-sm space-y-1 text-sm">
        {rows.map(([label, value]) => (
          <div key={label} className="flex justify-between gap-4">
            <dt className="text-slate-600">{label}</dt>
            <dd className="font-medium tabular-nums">{value}</dd>
          </div>
        ))}
      </dl>
      {waiting > 0 && (
        <p className="mt-3 text-sm">
          {waiting} more {waiting === 1 ? "job is" : "jobs are"} waiting. Press &quot;Fetch
          jobs&quot; again to get {waiting === 1 ? "it" : "them"}.
        </p>
      )}
      {!hasAdzuna && (
        <p className="mt-3 text-sm text-slate-600">
          Adzuna is optional. It was left out, because there is no key for it in the file .env.local.
        </p>
      )}
    </div>
  );
}
