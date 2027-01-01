import type { CvKind } from "./cv";
import { languageLevels } from "@/db/schema";
import type { GermanLevel } from "./parse/german-level";
import { readSkills } from "./parse/skills";

// Compares a job with your CV. Everything here is plain rules and maths, so the
// same job and CV always give the same score, and every point has a reason.

type CvEntry = { kind: CvKind; title: string; details: string[]; skills: string[]; level: string | null };
type Level = (typeof languageLevels)[number];

// What the score needs to know about you.
export type Me = {
  // For each skill: the projects and jobs that show it. None: it is only in a list.
  skills: Map<string, string[]>;
  german: Level | null;
  mode: "student" | "full_time";
  cities: string[];
  acceptRemote: boolean;
  maxHours: number;
};

type JobFacts = {
  jobKind: string;
  skills: string[];
  niceSkills: string[];
  germanLevel: GermanLevel | null;
  germanSource: string;
  city: string | null;
  workplace: string | null;
  minHours: number | null;
  maxHours: number | null;
};

export type SkillMatch = {
  skill: string;
  isMust: boolean;
  match: "yes" | "partly" | "no";
  through: string | null; // another skill of yours that gives this answer
  shownIn: string[];
};
export type Part = { name: string; points: number; max: number; reason: string };
export type Match =
  | { score: null; reason: string }
  | { score: number; cap: string | null; parts: Part[]; notStated: string[]; skills: SkillMatch[] };

// Whoever knows the left skill also works with the right ones.
const includes: Record<string, string[]> = {
  TypeScript: ["JavaScript"], React: ["JavaScript", "HTML"], "Vue.js": ["JavaScript", "HTML"],
  Svelte: ["JavaScript", "HTML"], Angular: ["TypeScript", "JavaScript", "HTML"],
  "Node.js": ["JavaScript"], Express: ["Node.js", "JavaScript"],
  NestJS: ["Node.js", "TypeScript", "JavaScript"], "Next.js": ["React", "JavaScript", "HTML"],
  "React Native": ["React", "JavaScript"], Django: ["Python"], Flask: ["Python"],
  FastAPI: ["Python", "REST"], Pandas: ["Python"], NumPy: ["Python"],
  PyTorch: ["Python", "Machine learning"], TensorFlow: ["Python", "Machine learning"],
  "scikit-learn": ["Python", "Machine learning"], pytest: ["Python"], Spring: ["Java"], JUnit: ["Java"],
  Laravel: ["PHP"], PostgreSQL: ["SQL"], MySQL: ["SQL"], "Tailwind CSS": ["CSS"], VBA: ["Excel"],
  GitHub: ["Git"], GitLab: ["Git"], Jenkins: ["CI/CD"],
};

// Skills that are similar. One of them counts half for another one.
const similar = [
  // Web pages and apps
  ["React", "Vue.js", "Angular", "Svelte"], ["React", "Next.js"], ["JavaScript", "TypeScript"],
  ["CSS", "Tailwind CSS"], ["React Native", "Flutter"], ["React", "React Native"],
  ["Android", "Kotlin"], ["iOS", "Swift"],
  // Servers
  ["Django", "Flask", "FastAPI"], ["Node.js", "Express", "NestJS"], ["REST", "GraphQL"],
  ["Java", "Kotlin", "C#"], ["Java", "Scala"], ["C#", ".NET"], ["C", "C++"], ["Kafka", "RabbitMQ"],
  // Data and AI
  ["SQL", "PostgreSQL", "MySQL"], ["Pandas", "NumPy"], ["Pandas", "Spark"], ["Databricks", "Spark"],
  ["Databricks", "Snowflake"], ["Power BI", "Tableau"], ["LLM", "Machine learning"],
  ["PyTorch", "TensorFlow", "scikit-learn", "Machine learning"],
  // Cloud, tools and tests
  ["AWS", "Azure", "Google Cloud"], ["Docker", "Kubernetes"], ["Terraform", "Ansible"],
  ["Linux", "Bash"], ["Bash", "PowerShell"], ["GitHub", "GitLab"], ["Jenkins", "CI/CD"],
  ["Selenium", "Playwright", "Cypress"], ["pytest", "JUnit"],
];

const shortNames = new Set(["C", "R", "Go"]);

export function readMe(
  cv: CvEntry[],
  profile: Pick<Me, "mode" | "cities" | "acceptRemote" | "maxHours"> & { germanLevel: Level | null },
): Me {
  const skills = new Map<string, string[]>();
  for (const { kind, title, details, skills: listed } of cv) {
    if (kind === "language") continue;
    // In your own list, "C" or "R" can only be the programming language.
    const names = [
      ...readSkills([title, ...details, ...listed].join("\n")),
      ...listed.flatMap((name) => name.split(/[\s/()]+/)).filter((name) => shortNames.has(name)),
    ];
    for (const name of new Set(names)) {
      const places = skills.get(name) ?? [];
      skills.set(name, kind === "project" || kind === "experience" ? [...places, title] : places);
    }
  }

  const german = cv.find((item) => item.kind === "language" && /^(?:german|deutsch)/i.test(item.title));
  const cvLevel = german?.level === "native" ? "C2" : (german?.level as Level | null | undefined);
  const { germanLevel, mode, cities, acceptRemote, maxHours } = profile;
  return { skills, german: germanLevel ?? cvLevel ?? null, mode, cities, acceptRemote, maxHours };
}

function matchSkill(skill: string, isMust: boolean, mine: Me["skills"]): SkillMatch {
  const answer = (match: SkillMatch["match"], through: string | null, shownIn: string[] = []) => ({
    skill, isMust, match, through, shownIn,
  });
  const direct = mine.get(skill);
  if (direct) return answer("yes", null, direct);

  const best = (names: string[]) =>
    names.filter((name) => mine.has(name)).sort((a, b) => mine.get(b)!.length - mine.get(a)!.length)[0];
  const parent = best(Object.keys(includes).filter((name) => includes[name].includes(skill)));
  if (parent) return answer("yes", parent, mine.get(parent));
  const close = best(similar.filter((group) => group.includes(skill)).flat());
  return close ? answer("partly", close, mine.get(close)) : answer("no", null);
}

const worth = { yes: 1, partly: 0.5, no: 0 };

// A post that names one skill tells us little. The missing ones up to three
// count a quarter, so that such a post is never a strong match.
const MIN_SKILLS = 3;
const UNKNOWN = 0.25;
function average(values: number[]): number {
  const unknown = Math.max(0, MIN_SKILLS - values.length);
  return (values.reduce((sum, value) => sum + value, 0) + unknown * UNKNOWN) / (values.length + unknown);
}

const CAP = 40;

export function matchJob(job: JobFacts, me: Me): Match {
  if (me.mode === "student" && job.jobKind !== "student") {
    return { score: null, reason: "This is not a student job, so it gets no score." };
  }
  if (me.skills.size === 0) return { score: null, reason: "Add your skills to My CV first." };
  if (job.skills.length === 0) {
    return { score: null, reason: "The post names no skill that the app knows, so there is nothing to compare." };
  }

  // When everything is only a plus, these skills are all we can compare.
  const nice = new Set(job.niceSkills.length < job.skills.length ? job.niceSkills : []);
  const skills = job.skills.map((skill) => matchSkill(skill, !nice.has(skill), me.skills));
  const must = skills.filter((skill) => skill.isMust);
  const extra = skills.filter((skill) => !skill.isMust);
  const parts: Part[] = [];
  const notStated: string[] = [];
  const caps: string[] = [];

  const addSkills = (name: string, max: number, list: SkillMatch[]) => {
    if (list.length === 0) return notStated.push(name);
    const found = list.filter((item) => item.match === "yes").length;
    const close = list.filter((item) => item.match === "partly").length;
    return parts.push({
      name,
      max,
      points: max * average(list.map((item) => worth[item.match])),
      reason: `${found} of ${list.length} in your CV${close ? `, ${close} similar` : ""}`,
    });
  };
  addSkills("Skills you need", 40, must);

  const used = skills.filter((item) => item.match !== "no" && item.shownIn.length > 0);
  parts.push({
    name: "Shown in your projects or jobs",
    max: 20,
    points: 20 * average(skills.map((item) => (item.shownIn.length > 0 ? worth[item.match] : 0))),
    reason: `${used.length} of ${skills.length} skills`,
  });

  if (job.germanLevel === null) {
    notStated.push("German level");
  } else if (job.germanLevel === "none") {
    parts.push({ name: "German", max: 20, points: 20, reason: "Not required" });
  } else {
    const needed = `${job.germanLevel}${job.germanSource === "guessed" ? " (a guess)" : ""}`;
    const mine = me.german ? languageLevels.indexOf(me.german) : -1;
    const below = languageLevels.indexOf(job.germanLevel) - mine;
    const has = me.german ? `you have ${me.german}` : "your level is not in Settings or My CV";
    parts.push({
      name: "German",
      max: 20,
      points: below <= 0 ? 20 : below === 1 ? 10 : 0,
      reason: `Needs ${needed}, ${has}`,
    });
    // A guessed level is not sure enough to push a job down that far.
    if (below >= 2 && job.germanSource !== "guessed") caps.push(`needs ${needed} German, ${has}`);
  }

  const isRemote = job.workplace === "remote" && me.acceptRemote;
  if (isRemote) {
    parts.push({ name: "Place", max: 5, points: 5, reason: "Remote" });
  } else if (!job.city) {
    notStated.push("City");
  } else {
    const fits = me.cities.length === 0 || me.cities.includes(job.city);
    parts.push({
      name: "Place",
      max: 5,
      points: fits ? 5 : 0,
      reason: fits ? job.city : `${job.city} is not one of your cities`,
    });
    if (!fits) caps.push(`${job.city} is not one of your cities`);
  }

  if (job.minHours === null && job.maxHours === null) {
    notStated.push("Hours");
  } else {
    const fits = job.minHours === null || job.minHours <= me.maxHours;
    const reason = fits
      ? `Fits your ${me.maxHours} hours a week`
      : `Needs ${job.minHours} hours a week, you have ${me.maxHours}`;
    parts.push({ name: "Hours", max: 5, points: fits ? 5 : 0, reason });
    if (!fits) caps.push(`needs ${job.minHours} hours a week, you have ${me.maxHours}`);
  }
  addSkills("Skills that are a plus", 10, extra);

  // What the post does not say is left out, and the rest counts up to 100.
  const points = parts.reduce((sum, part) => sum + part.points, 0);
  const max = parts.reduce((sum, part) => sum + part.max, 0);
  const score = Math.round((points / max) * 100);
  return {
    score: caps.length > 0 ? Math.min(CAP, score) : score,
    cap: caps.length > 0 && score > CAP ? `Not more than ${CAP}: ${caps.join(", and ")}.` : null,
    parts,
    notStated,
    skills,
  };
}

export type MatchGroup = "strong" | "maybe" | "weak";
export const matchGroup = (score: number): MatchGroup =>
  score >= 75 ? "strong" : score >= 50 ? "maybe" : "weak";
