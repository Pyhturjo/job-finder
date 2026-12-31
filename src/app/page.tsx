import { buildSteps, countDone } from "@/lib/build-steps";

export default function HomePage() {
  return (
    <main className="mx-auto max-w-2xl px-4 py-10">
      <h1 className="text-3xl font-bold">Job Finder</h1>
      <p className="mt-3 text-slate-700">
        Finds working student (Werkstudent) software jobs in Germany.
      </p>

      <section className="mt-8 rounded-lg border border-slate-200 bg-white p-5">
        <h2 className="text-lg font-semibold">Building Version 1</h2>
        <p className="mt-1 text-sm text-slate-600">
          {countDone(buildSteps)} of {buildSteps.length} steps finished
        </p>
        <ol className="mt-4 space-y-2">
          {buildSteps.map((step, index) => (
            <li key={step.title} className="flex justify-between gap-4">
              <span>
                {index + 1}. {step.title}
              </span>
              <span
                className={
                  step.done
                    ? "shrink-0 font-medium text-green-700"
                    : "shrink-0 text-slate-600"
                }
              >
                {step.done ? "Done" : "Not yet"}
              </span>
            </li>
          ))}
        </ol>
      </section>
    </main>
  );
}
