export type CityJob = {
  city: string | null;
  companyName: string;
  germanLevel: string | null;
  skills: string[];
};

export type CityStats = {
  city: string;
  jobs: number;
  companies: number;
  noGermanPercent: number;
  unknownGermanPercent: number;
  topSkills: { name: string; jobs: number }[];
};

// Below this number, one single job changes the percentages too much.
export const MIN_JOBS_TO_COMPARE = 10;

function topSkills(jobs: CityJob[]): CityStats["topSkills"] {
  const counts = new Map<string, number>();
  for (const skill of jobs.flatMap((job) => job.skills)) {
    counts.set(skill, (counts.get(skill) ?? 0) + 1);
  }
  return [...counts]
    .map(([name, count]) => ({ name, jobs: count }))
    .sort((a, b) => b.jobs - a.jobs || a.name.localeCompare(b.name, "en"))
    .slice(0, 5);
}

export function compareCities(jobs: CityJob[]): CityStats[] {
  const byCity = Map.groupBy(
    jobs.filter((job) => job.city !== null),
    (job) => job.city as string,
  );
  const percent = (part: CityJob[], all: CityJob[]) =>
    Math.round((part.length / all.length) * 100);

  return [...byCity]
    .map(([city, inCity]) => ({
      city,
      jobs: inCity.length,
      companies: new Set(inCity.map((job) => job.companyName)).size,
      noGermanPercent: percent(inCity.filter((job) => job.germanLevel === "none"), inCity),
      unknownGermanPercent: percent(inCity.filter((job) => job.germanLevel === null), inCity),
      topSkills: topSkills(inCity),
    }))
    .sort((a, b) => b.jobs - a.jobs || a.city.localeCompare(b.city, "de"));
}
