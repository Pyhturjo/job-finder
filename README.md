# Job Finder

A web app that finds working student (Werkstudent) software jobs in Germany and tracks applications.

Student jobs in Germany have their own rules: weekly hours, German level, enrolment. Job boards hide these in the text. This app reads them from every post, so you can filter by them.

**Status:** Version 1 is built and is being checked with real jobs. See [PROGRESS.md](PROGRESS.md).

## What it does

- Gets jobs from Arbeitnow, Arbeitsagentur (the German state job agency), Adzuna and from company pages on Personio, Recruitee, Greenhouse, Lever, Ashby and SmartRecruiters
- Reads the hours, German level, skills, city and deadline from each post. When a post is unclear, it says "not stated"
- Shows a job once when it comes from two sources
- Keeps your status, notes and history for each job
- Compares cities by number of jobs, German level and skills
- Lets you paste jobs from any other page

## Run it on your computer

You need [Node.js](https://nodejs.org) 22.12 or newer (24 or 26 is best).

```
npm install
npm run dev
```

Then open http://localhost:3000. Press Ctrl + C to stop the app.

Your jobs are saved in the `data` folder on your computer. Run the app in one window only, because this database can't be opened twice.

There is no login yet, so don't put the app online.

### Adzuna (optional)

Adzuna needs a key. A new key has only 25 test calls, and one fetch uses 2 to 10. More calls need a plan and a payment card. Without a key, the app works and leaves Adzuna out.

1. Create an account on [developer.adzuna.com](https://developer.adzuna.com).
2. Copy `.env.example` to a new file `.env.local` and fill in `ADZUNA_APP_ID` and `ADZUNA_APP_KEY`.
3. Start the app again.

Adzuna sends only the first lines of each post, so many facts are "not stated" for its jobs.

The Arbeitsagentur source uses the same address as the agency's own website. It is not an official offer for other apps, so it can stop working one day. The other sources are not affected then.

## Run the tests

```
npm test
```

The tests use saved samples in `tests/fixtures` and need no internet.

## Where things are

| Folder | What is in it |
|---|---|
| `src/app` | the pages |
| `src/components` | parts of the pages |
| `src/lib/sources` | one file for each job source |
| `src/lib/parse` | functions that read facts from a post |
| `src/server` | database reads and writes |
| `src/db` | the tables |

## Built with

Next.js, React, TypeScript, Tailwind CSS, PostgreSQL (PGlite on your own computer), Drizzle ORM, Zod and Vitest.
