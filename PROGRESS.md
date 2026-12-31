# Progress

## Finished

### Version 1
- [x] Task 1: project, test tool (Vitest) and start page
- [x] Task 2: database tables, first migration and the PGlite/PostgreSQL switch

## Next task

- [ ] Task 3: functions that read hours, German level, skills and more from a job post, with tests

## Decisions

- **2026-12-31:** The repository is public, so API keys, my CV, phone number and real job data stay out of it.
- **2026-12-31:** No code style checker (ESLint) was added, to keep the setup small.
- **2026-12-31:** Next.js "Cache Components" is off to keep the code simpler to learn.
- **2026-12-31:** shadcn/ui will be added when the first screen needs it, not in task 1.
- **2026-12-31:** The app updates the database tables by itself when it starts. Check this again before going online in Version 3.
- **2026-12-31:** In `german_level`, "none" means German is not required, and empty means the post does not say.

## Problems

- `npm install` reports 4 moderate warnings. They come from drizzle-kit, a tool used only while developing, and are about a development server that this project does not run. Don't use `npm audit fix --force`: it installs a very old version.
