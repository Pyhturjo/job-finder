import Link from "next/link";
import type { ReactNode } from "react";
import type { Match, SkillMatch } from "@/lib/match";
import { MatchBadge } from "./match-badge";
import { cardStyle, linkStyle } from "./styles";

function SkillGroup({
  title,
  help,
  skills,
  describe,
}: {
  title: string;
  help: string;
  skills: SkillMatch[];
  describe: (skill: SkillMatch) => ReactNode;
}) {
  if (skills.length === 0) return null;
  return (
    <div>
      <h3 className="font-semibold">
        {title} ({skills.length})
      </h3>
      <p className="text-sm text-muted">{help}</p>
      <ul className="mt-2 space-y-1">
        {skills.map((skill) => (
          <li key={skill.skill} className="break-words">
            <span className="font-medium">{skill.skill}</span>
            {!skill.isMust && <span className="text-sm text-muted"> (a plus)</span>}
            <span className="text-sm text-muted"> {describe(skill)}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

// The score with every reason behind it, and what to do about it.
export function MatchReport({ match }: { match: Match }) {
  const heading = (
    <h2 id="match" className="text-xl font-semibold">
      How you match
    </h2>
  );
  if (match.score === null) {
    return (
      <section aria-labelledby="match" className={cardStyle}>
        {heading}
        <p className="mt-2">
          {match.reason}{" "}
          {match.reason.includes("My CV") && (
            <Link href="/cv" className={linkStyle}>
              Open My CV
            </Link>
          )}
        </p>
      </section>
    );
  }

  const { score, cap, parts, notStated, skills } = match;
  const inCv = skills.filter((skill) => skill.match === "yes" && !skill.through);
  const close = skills.filter((skill) => skill.match !== "no" && skill.through);
  const missing = skills.filter((skill) => skill.match === "no");

  return (
    <section aria-labelledby="match" className={cardStyle}>
      <div className="flex flex-wrap items-center gap-3">
        {heading}
        <MatchBadge score={score} />
      </div>
      {cap && <p className="mt-2 font-medium text-red-700">{cap}</p>}

      <div className="mt-4 grid gap-5 sm:grid-cols-3">
        <SkillGroup
          title="In your CV"
          help="The post uses the same word."
          skills={inCv}
          describe={({ shownIn }) =>
            shownIn.length > 0 ? `shown in ${shownIn.join(", ")}` : "not shown in a project or job yet"
          }
        />
        <SkillGroup
          title="Similar"
          help="Not the same skill, but one of yours is near to it, so it counts too."
          skills={close}
          describe={({ through, match }) =>
            match === "yes" ? `your CV says ${through}, which uses it: full points` : `your CV says ${through}: half points`
          }
        />
        <SkillGroup
          title="Not in your CV"
          help="Learn it, or add it if you know it."
          skills={missing}
          describe={() => null}
        />
      </div>

      <details className="mt-4 border-t border-line pt-3">
        <summary className="w-fit cursor-pointer font-medium">Where the {score} comes from</summary>
        <table className="mt-2 w-full text-left text-sm">
          <thead className="sr-only">
            <tr>
              <th scope="col">Part</th>
              <th scope="col">Points</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-line">
            {parts.map((part) => (
              <tr key={part.name}>
                <th scope="row" className="py-2 pr-3 font-normal">
                  <span className="font-medium">{part.name}</span>
                  <span className="block text-muted">{part.reason}</span>
                </th>
                <td className="py-2 text-right whitespace-nowrap tabular-nums">
                  {Math.round(part.points)} of {part.max}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        <p className="mt-2 text-sm text-muted">
          {notStated.length > 0 && `Not stated in the post, so not counted: ${notStated.join(", ")}. `}
          The points are then counted up to 100. The app knows common software skills only, so read
          the post too. When a post names fewer than three skills, the score is less sure and can&apos;t
          reach 100.
        </p>
      </details>
    </section>
  );
}
