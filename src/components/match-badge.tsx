import { matchGroup } from "@/lib/match";

const looks = {
  strong: { words: "Strong match", color: "bg-emerald-700 text-white" },
  maybe: { words: "Possible match", color: "bg-amber-200 text-amber-950" },
  weak: { words: "Weak match", color: "bg-slate-200 text-slate-700" },
};

// Jobs without a score show nothing, because "0" would be wrong.
export function MatchBadge({ score }: { score: number | null }) {
  if (score === null) return null;
  const { words, color } = looks[matchGroup(score)];
  return (
    <span className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-sm ${color}`}>
      {words} <strong className="tabular-nums">{score}</strong>
      <span className="sr-only">of 100</span>
    </span>
  );
}
