export type BuildStep = {
  title: string;
  done: boolean;
};

// The Version 1 steps, shown on the start page.
// Change "done" to true when a step is finished and tested.
export const buildSteps: BuildStep[] = [
  { title: "Project, tests and start page", done: true },
  { title: "Database", done: false },
  { title: "Reading job posts", done: false },
  { title: "Jobs from Arbeitnow", done: false },
  { title: "Fetch jobs button", done: false },
  { title: "Jobs list with search and filters", done: false },
  { title: "Job details, status and notes", done: false },
  { title: "Personio, Recruitee and the Companies page", done: false },
  { title: "Greenhouse, Lever and Ashby", done: false },
  { title: "Paste a job", done: false },
  { title: "City comparison and Settings", done: false },
];

export function countDone(steps: BuildStep[]): number {
  return steps.filter((step) => step.done).length;
}
