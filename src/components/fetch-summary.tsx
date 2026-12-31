import type { FetchResult } from "@/server/fetch-jobs";

export function FetchSummary({ result }: { result: FetchResult }) {
  const broken = result.skipped - result.outsideGermany;
  const rows: [string, number][] = [
    ["Jobs read", result.found],
    ["New jobs saved", result.new],
    ["Already saved, now up to date", result.updated],
    ["Left out: outside Germany", result.outsideGermany],
    ["Left out: could not be read", broken],
  ];

  return (
    <div>
      {result.error && (
        <p role="alert" className="mb-3 text-red-700">
          Arbeitnow stopped early. {result.error}
        </p>
      )}
      <dl className="space-y-1 text-sm">
        {rows.map(([label, value]) => (
          <div key={label} className="flex justify-between gap-4">
            <dt className="text-slate-600">{label}</dt>
            <dd className="font-medium tabular-nums">{value}</dd>
          </div>
        ))}
      </dl>
    </div>
  );
}
