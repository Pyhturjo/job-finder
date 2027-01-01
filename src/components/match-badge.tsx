import { matchGroup } from "@/lib/match";

const looks = {
  strong: { words: "Strong match", color: "bg-brand text-white" },
  maybe: { words: "Possible match", color: "bg-ink text-white" },
  weak: { words: "Weak match", color: "bg-soft text-ink" },
};

// Jobs without a score show nothing, because "0" would be wrong.
export function MatchBadge({ score }: { score: number | null }) {
  if (score === null) return null;
  const { words, color } = looks[matchGroup(score)];
  return (
    <span className={`inline-flex items-center gap-1.5 rounded-md px-2 py-0.5 text-sm ${color}`}>
      {words} <strong className="tabular-nums">{score}</strong>
      <span className="sr-only">of 100</span>
    </span>
  );
}
