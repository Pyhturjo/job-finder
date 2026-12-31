# Progress

## Finished

### Version 1
- [x] Task 1: project, test tool (Vitest) and start page
- [x] Task 2: database tables, first migration and the PGlite/PostgreSQL switch
- [x] Task 3: functions that read job type, hours, German level, skills, city, remote, enrolment, semesters and deadline, plus a check for the same job on two pages
- [x] Task 4: jobs from Arbeitnow, saved without duplicates
- [x] Task 5: "Fetch jobs" button with a result summary

## Next task

- [ ] Task 6: jobs list with search and filters

## Decisions

- **2026-12-31:** The repository is public, so API keys, my CV, phone number and real job data stay out of it.
- **2026-12-31:** No code style checker (ESLint) was added, to keep the setup small.
- **2026-12-31:** Next.js "Cache Components" is off to keep the code simpler to learn.
- **2026-12-31:** shadcn/ui will be added when the first screen needs it, not in task 1.
- **2026-12-31:** The app updates the database tables by itself when it starts. Check this again before going online in Version 3.
- **2026-12-31:** In `german_level`, "none" means German is not required, and empty means the post does not say.
- **2026-12-31:** When a post gives two different German levels or hours that don't fit together, the result is "unknown", not a guess.
- **2026-12-31:** "Intern" in a title also counts as an internship, and "native" or "Muttersprache" counts as C2.
- **2026-12-31:** A deadline counts only when the post gives the year. Dates like 01/02/2027 are skipped because they can mean two different days.
- **2026-12-31:** Arbeitnow also lists jobs in the Netherlands, France, the UK and Switzerland. Jobs that are clearly outside Germany are not saved. Jobs with an unclear place are saved.
- **2026-12-31:** Arbeitnow says "remote: false" for almost every job, so we save that as "not stated".
- **2026-12-31:** All jobs in Germany are saved, not only student jobs. The jobs list will filter them, and full-time mode needs the others later.

## Problems

- Arbeitnow has few student software jobs: 5 pages (one week) had 39 student jobs, and most were in marketing, HR or finance. The company pages in tasks 8 and 9 should add more.
- The words "AI" and "data" in a title also match some marketing jobs.
- `npm install` reports 4 moderate warnings. They come from drizzle-kit, a tool used only while developing, and are about a development server that this project does not run. Don't use `npm audit fix --force`: it installs a very old version.
