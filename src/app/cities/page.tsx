import type { Metadata } from "next";
import Link from "next/link";
import { PageFrame } from "@/components/page-frame";
import { linkStyle } from "@/components/styles";
import { type CityStats, MIN_JOBS_TO_COMPARE } from "@/lib/city-stats";
import { jobsUrl } from "@/lib/job-filters";
import { formatDate } from "@/lib/labels";
import { getCityComparison } from "@/server/cities";
import { getPageDb } from "@/server/request-db";

export const metadata: Metadata = { title: "Cities" };

function CityFacts({ stats }: { stats: CityStats }) {
  if (stats.jobs < MIN_JOBS_TO_COMPARE) {
    return <p className="text-sm text-slate-600">Too few jobs to compare</p>;
  }
  const facts = [
    ["German not required", `${stats.noGermanPercent}%`],
    ["German level not stated", `${stats.unknownGermanPercent}%`],
    ["Top skills", stats.topSkills.map((skill) => `${skill.name} (${skill.jobs})`).join(", ") || "none found"],
  ];
  return (
    <dl className="grid gap-x-6 gap-y-1 text-sm sm:grid-cols-[auto_1fr]">
      {facts.map(([label, value]) => (
        <div key={label} className="contents">
          <dt className="text-slate-600">{label}</dt>
          <dd className="mb-1 font-medium sm:mb-0">{value}</dd>
        </div>
      ))}
    </dl>
  );
}

export default async function CitiesPage() {
  const { cities, total, withoutCity, from, to } = await getCityComparison(await getPageDb());

  return (
    <PageFrame
      title="Cities"
      intro="Where are the student software jobs? This page counts only the jobs saved in this app, from the job boards, the companies you follow and jobs you added. The real market is bigger."
    >
      {total === 0 ? (
        <p>
          There are no student software jobs to count yet.{" "}
          <Link href="/" className={linkStyle}>
            Fetch jobs
          </Link>
        </p>
      ) : (
        <>
          <p className="text-sm text-slate-600">
            {total} open jobs, posted from {formatDate(from)} to {formatDate(to)}.
            {withoutCity > 0 && ` ${withoutCity} of them name no city.`}
          </p>
          <ul className="mt-4 divide-y divide-slate-200 border-y border-slate-200">
            {cities.map((stats) => (
              <li key={stats.city} className="grid gap-2 py-4 md:grid-cols-[18rem_1fr]">
                <div>
                  <h2 className="font-medium">
                    <Link href={jobsUrl({ city: stats.city })} className={linkStyle}>
                      {stats.city}
                    </Link>
                  </h2>
                  <p className="text-sm">
                    {stats.jobs === 1 ? "1 job" : `${stats.jobs} jobs`} at{" "}
                    {stats.companies === 1 ? "1 company" : `${stats.companies} companies`}
                  </p>
                </div>
                <CityFacts stats={stats} />
              </li>
            ))}
          </ul>
        </>
      )}
    </PageFrame>
  );
}
