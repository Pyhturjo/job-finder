// Each skill has the spellings we look for. "exactCase" is for names that are
// also normal words, such as "Excel" (to excel) or "Rust".
type Skill = { name: string; spellings: string; exactCase?: boolean };

const skillList: Skill[] = [
  { name: "JavaScript", spellings: "javascript|ecmascript" },
  { name: "TypeScript", spellings: "typescript" },
  { name: "Java", spellings: "java" },
  { name: "Python", spellings: "python" },
  { name: "C++", spellings: "c\\+\\+" },
  { name: "C#", spellings: "c#" },
  { name: ".NET", spellings: "\\.net|dotnet" },
  { name: "PHP", spellings: "php" },
  { name: "Ruby", spellings: "ruby(?:\\s+on\\s+rails)?" },
  { name: "Kotlin", spellings: "kotlin" },
  { name: "Swift", spellings: "Swift", exactCase: true },
  { name: "Rust", spellings: "Rust", exactCase: true },
  { name: "Scala", spellings: "scala" },
  { name: "Go", spellings: "golang" },
  { name: "MATLAB", spellings: "matlab" },
  { name: "SQL", spellings: "sql" },
  { name: "PostgreSQL", spellings: "postgres(?:ql)?" },
  { name: "MySQL", spellings: "mysql" },
  { name: "MongoDB", spellings: "mongo\\s?db" },
  { name: "Redis", spellings: "redis" },
  { name: "HTML", spellings: "html5?" },
  { name: "CSS", spellings: "css3?" },
  { name: "Tailwind CSS", spellings: "tailwind(?:\\s?css)?" },
  { name: "React", spellings: "react(?:\\.?js)?" },
  { name: "React Native", spellings: "react\\s+native" },
  { name: "Next.js", spellings: "next\\.?js" },
  { name: "Vue.js", spellings: "vue(?:\\.?js)?" },
  { name: "Angular", spellings: "angular(?:js)?" },
  { name: "Svelte", spellings: "svelte" },
  { name: "Node.js", spellings: "Node|[Nn]ode\\.?[Jj][Ss]", exactCase: true },
  { name: "Express", spellings: "express\\.?js" },
  { name: "Spring", spellings: "spring\\s?(?:boot|framework)" },
  { name: "Django", spellings: "django" },
  { name: "Flask", spellings: "Flask", exactCase: true },
  { name: "FastAPI", spellings: "fast\\s?api" },
  { name: "Laravel", spellings: "laravel" },
  { name: "Flutter", spellings: "flutter" },
  { name: "Android", spellings: "android" },
  { name: "iOS", spellings: "ios" },
  { name: "Docker", spellings: "docker" },
  { name: "Kubernetes", spellings: "kubernetes|k8s" },
  { name: "AWS", spellings: "aws|amazon\\s+web\\s+services" },
  { name: "Azure", spellings: "azure" },
  { name: "Google Cloud", spellings: "google\\s+cloud(?:\\s+platform)?|gcp" },
  { name: "Terraform", spellings: "terraform" },
  { name: "Linux", spellings: "linux" },
  { name: "Git", spellings: "git" },
  { name: "CI/CD", spellings: "ci\\s?/\\s?cd" },
  { name: "Jenkins", spellings: "jenkins" },
  { name: "REST", spellings: "REST(?:ful)?|[Rr]estful", exactCase: true },
  { name: "GraphQL", spellings: "graphql" },
  { name: "Kafka", spellings: "kafka" },
  { name: "Spark", spellings: "Spark|PySpark", exactCase: true },
  { name: "Pandas", spellings: "pandas" },
  { name: "NumPy", spellings: "numpy" },
  { name: "PyTorch", spellings: "pytorch" },
  { name: "TensorFlow", spellings: "tensorflow" },
  { name: "scikit-learn", spellings: "scikit-learn|sklearn" },
  { name: "Power BI", spellings: "power\\s?bi" },
  { name: "Tableau", spellings: "tableau" },
  { name: "Excel", spellings: "Excel", exactCase: true },
  { name: "SAP", spellings: "SAP", exactCase: true },
  { name: "Figma", spellings: "figma" },
  { name: "Selenium", spellings: "selenium" },
  { name: "Playwright", spellings: "playwright" },
  { name: "Cypress", spellings: "cypress" },
  { name: "Jira", spellings: "jira" },
  { name: "GitHub", spellings: "github" },
  { name: "GitLab", spellings: "gitlab" },
  { name: "Bash", spellings: "bash" },
  { name: "PowerShell", spellings: "powershell" },
  { name: "Ansible", spellings: "ansible" },
  { name: "Elasticsearch", spellings: "elastic\\s?search" },
  { name: "RabbitMQ", spellings: "rabbitmq" },
  { name: "NestJS", spellings: "nest\\.?js" },
  { name: "Airflow", spellings: "airflow" },
  { name: "Databricks", spellings: "databricks" },
  { name: "Snowflake", spellings: "snowflake" },
  { name: "dbt", spellings: "dbt" },
  { name: "Grafana", spellings: "grafana" },
  { name: "pytest", spellings: "pytest" },
  { name: "JUnit", spellings: "junit" },
  { name: "Unity", spellings: "Unity", exactCase: true },
  { name: "VBA", spellings: "vba" },
  { name: "n8n", spellings: "n8n" },
  { name: "Machine learning", spellings: "machine[\\s-]learning|maschinelle[sn]?\\s+lernen" },
  { name: "LLM", spellings: "llms?|large\\s+language\\s+models?" },
];

const matchers = skillList.map(({ name, spellings, exactCase }) => ({
  name,
  pattern: new RegExp(
    `(?<![\\p{L}\\p{N}])(?:${spellings})(?![\\p{L}\\p{N}+#])`,
    exactCase ? "u" : "iu",
  ),
}));

const listBreak = "[,;:(/•\\n]|(?<!\\p{L})(?:und|and|oder|or)(?!\\p{L})";
const lastItem = new RegExp(`(?:^|${listBreak})([^,;:(/•\\n]{1,30})$`, "iu");
// "C", "R" and "Go" are too short to trust alone. They must stand by themselves
// in a list, right next to a skill we know: "Python, R, SQL".
const shortName = new RegExp(
  `(?<=(?:^|${listBreak})\\s*)(C|R|Go)(?=\\s*(?:$|[,;)/•\\n]|\\.(?:\\s|$)|(?:und|and|oder|or)\\s))`,
  "gu",
);

function hasKnownSkill(text: string): boolean {
  return matchers.some(({ pattern }) => pattern.test(text));
}

export function readSkills(text: string): string[] {
  const found = new Set(
    matchers.filter(({ pattern }) => pattern.test(text)).map(({ name }) => name),
  );

  for (const match of text.matchAll(shortName)) {
    const before = text
      .slice(0, match.index)
      .replace(/\s*(?:[,/]|(?<!\p{L})(?:und|and|oder|or))\s*$/iu, "");
    const after = text
      .slice(match.index + match[0].length)
      .replace(/^\s*(?:[,/]|(?:und|and|oder|or)\s)\s*/iu, "");
    const previousItem = before.match(lastItem)?.[1] ?? before.slice(-20);
    const nextItem = after.split(/[,;)/•\n.]/u)[0].slice(0, 30);
    if (hasKnownSkill(previousItem) || hasKnownSkill(nextItem)) found.add(match[1]);
  }

  return [...found].sort((a, b) => a.localeCompare(b, "en"));
}

// How a post writes a skill: "Postgres" for PostgreSQL. null: it doesn't name it.
export function findSpelling(skill: string, text: string): string | null {
  return matchers.find(({ name }) => name === skill)?.pattern.exec(text)?.[0] ?? null;
}
