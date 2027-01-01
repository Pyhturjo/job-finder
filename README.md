# Job Finder

A web app that finds working student (Werkstudent) software jobs in Germany and tracks applications.

Student jobs in Germany have their own rules: weekly hours, German level, enrolment. Job boards hide these in the text. This app reads them from every post, so you can filter by them.

**Live:** https://job-finder-kappa-sable.vercel.app (my own copy, so it opens with a login only)

**Status:** Version 1 (find and track jobs) is finished. Version 2 (match jobs with a CV and write applications) is built and being tested with real jobs. Version 3 (online, with a daily search) is in progress. See [PROGRESS.md](PROGRESS.md).

## What it does

- Gets jobs from Arbeitnow, Arbeitsagentur (the German state job agency), workingstudentjobs.de, a public job list on GitHub and from company pages on Personio, Recruitee, Greenhouse, Lever, Ashby and SmartRecruiters
- Reads the hours, German level, skills, city and deadline from each post. When a post is unclear, it says "not stated"
- Looks for new jobs every morning with GitHub Actions. On your own computer, it looks when you open it and the last time was more than 12 hours ago
- Shows a job once when it comes from two sources
- Keeps your status, notes and history for each job
- Filters by the day a job was posted, remote, hybrid or on-site, German level, hours, city, skill and more
- Compares cities by number of jobs, German level and skills
- Lets you paste jobs from any other page
- Keeps a master CV with everything you have done, and compares it with every job: a score from 0 to 100 with all its reasons, and the skills that are missing
- Fills in the master CV from a PDF or Word file, on your own computer, and lets you check it before saving
- Makes a CV for one job from the master CV: it suggests what to show first, you say yes or no to each change, and new skills, numbers, dates or language levels are refused
- Saves that CV as a PDF with one column and real text, in English or as a German "tabellarischer Lebenslauf"
- Writes a draft of the cover letter in English or German from your CV and the post, with gaps for what only you can know
- Checks that the CV names what employers in Germany look for: work permit, hours, start date and German level
- Shows all applications on a board, where you drag each job from "Saved" to "Offer", and marks those without a reply after 30 days
- Explains a German post: the facts in English, the tasks, the requirements and the exact words about the German level

All of this runs without a paid service, on your own computer or online.

## Run it on your computer

You need [Node.js](https://nodejs.org) 22.12 or newer (24 or 26 is best).

```
npm install
npm run dev
```

Then open http://localhost:3000. Press Ctrl + C to stop the app.

Your jobs and your CV are saved in the `data` folder on your computer. Run the app in one window only, because this database can't be opened twice.

To use an online PostgreSQL database such as Supabase, copy `.env.example` to `.env.local`, fill in the two database values and start the app again. Then open Settings > Online database and copy your data.

### Login

The login uses [Supabase Auth](https://supabase.com/docs/guides/auth) and lets one email address in. Make one user in your Supabase project, switch off new sign-ups, and fill in `SUPABASE_URL`, `SUPABASE_PUBLISHABLE_KEY` and `ALLOWED_EMAIL` in `.env.local`. Without these three, `npm run dev` works without a login on your own computer, and everywhere else the app stays closed.

### About the job sources

The Arbeitsagentur source uses the same address as the agency's own website. It is not an official offer for other apps, so it can stop working one day. The other sources are not affected then.

The GitHub job list is [europe-tech-internships-2027](https://github.com/wiks-sq/europe-tech-internships-2027) by wiks-sq (CC BY 4.0), and only its jobs in Germany are used.

Part of the starter list of companies was found through this list and two more: [werkstudent-praktikum-jobs](https://github.com/heynish/werkstudent-praktikum-jobs) and [europe-internships](https://github.com/ryuukonami/europe-internships).

### Daily search

`.github/workflows/daily.yml` runs `npm run daily` every morning. It needs two repository secrets, `DATABASE_URL` and `DATABASE_PASSWORD`, with the same values as in `.env.local`. When a run fails, GitHub sends an email.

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
| `scripts` | the daily search |

## Built with

Next.js, React, TypeScript, Tailwind CSS, PostgreSQL (PGlite on your own computer), Drizzle ORM, Zod, react-pdf, unpdf and Vitest. The PDFs use the font IBM Plex Sans (its license is in `assets/fonts`).
