# Progress

## Finished

### Version 1
- [x] Task 1: project, test tool (Vitest) and start page
- [x] Task 2: database tables, first migration and the PGlite/PostgreSQL switch
- [x] Task 3: functions that read job type, hours, German level, skills, city, remote, enrolment, semesters and deadline, plus a check for the same job on two pages
- [x] Task 4: jobs from Arbeitnow, saved without duplicates
- [x] Task 5: "Fetch jobs" button with a result summary
- [x] Task 6: jobs list with search and filters
- [x] Task 7: job details, status menu, notes and history
- [x] Task 8: Personio and Recruitee, Companies page
- [x] Task 9: Greenhouse, Lever and Ashby
- [x] Task 10: paste a job
- [x] Task 11: city comparison and Settings
- [x] Extra: posts older than 60 days are left out, with a link to show them
- [x] Extra: SmartRecruiters, for very big companies (Bosch to begin with)
- [x] Extra: buttons that open a search on LinkedIn and Indeed, and a paste box that fills in the title, company and city
- [x] Extra: two more job boards, Arbeitsagentur and workingstudentjobs.de

### "Done when" checks for Version 1
- [x] Fetching twice adds no duplicates (real second run: 0 new, 741 updated)
- [x] One broken source doesn't stop the others (tested with samples)
- [x] At least 30 real student software jobs, or the app shows why there are fewer (more than 30 on 31 December 2026, after adding companies)
- [x] 20 jobs checked, at least 17 right (third group: 18 of 20, see "The 20-job check")
- [x] Status and notes are still there after fetching again (tested with samples)
- [x] All tests pass and the list works on a phone-size screen

### Version 2
- [x] Task 1: Master CV page (add, edit, move and delete), also in the export and in "Delete everything"
- [x] Upload a CV (PDF or Word): the app fills in the CV page, and I check it before it is saved (tested with sample CVs)
- [x] Task 2: match score, free and without AI: 0 to 100 for each student job, with every reason, and "Best match first" in the jobs list

- [x] Task 3: Tailor my CV: suggestions with yes or no, own wording, "5 of 6 requirements shown" before and after, a warning for gaps longer than 3 months
- [x] Task 4 and 5: English CV and German "tabellarischer Lebenslauf" as PDF
- [x] Task 6: cover letter draft in English and German
- [x] Task 7: German post helper
- [x] Extra: application board with drag and drop, and a mark for applications without a reply after 30 days
- [x] Extra: the app gets new jobs by itself when I open it and the last run is older than 12 hours. I can use the app during a run.
- [x] Extra: more similar skills in the match score
- [x] Extra: Germany check for the CV (work permit, hours and start date, German level)

### Version 3
- [x] Task 1: Supabase database. Every table has Row Level Security (only the app can read it), and Settings > Online database copies my data. On 1 January 2027, 5,943 entries were copied to Supabase.
- [x] Task 2: login with email and password, only for my email. I logged in with my own Supabase user, and a wrong password is refused.
- [x] Task 4: the app is online at https://job-finder-kappa-sable.vercel.app. I logged in there from a private window on 1 January 2027.
- [ ] Task 5: the daily search on GitHub Actions, every morning at 05:23 UTC. The code is ready and waits for its first run.
- [x] Extra: new look with red, near-black and warm grey, a logo, and a login form in the middle of the page. The home page starts with the best new jobs of the week
- [x] Task 3: the login is checked in every page, server action and route, and a test fails when one forgets it

### "Done when" checks for Version 2
- [ ] 20 real jobs rated by me (strong, maybe, no) and compared with the scores: stopped after 8, so this is open. I would apply to all 8. Their scores are 100, 100, 86, 84, 82, 72, 70 and 62, so five agree with "strong match" (75 or more) and three are below it. The job with 62 lost only 3 points for Flask and Vue.js, but 20 because it needs German without naming a level. The test CV has A2, so the rule stays as it is. The CV in the app was only a test CV, so these ratings say nothing about my real skills yet. No job with a low score was rated, so nobody knows yet if the low scores are right.
- [x] The same job and CV don't call the AI twice: there is no AI, so nothing costs money
- [x] Tests prove that invented skills, numbers and language levels are refused
- [x] Both PDFs pass the PDF test with a sample CV: text can be copied in the right order, ä ö ü ß are right, one page
- [ ] The same PDF test with my real CV

## Next task

- [ ] Make one real CV in each language and check that it fits on one page.
- [ ] Turn off new sign-ups in Supabase.
- [ ] Add DATABASE_URL and DATABASE_PASSWORD as secrets on GitHub and start the daily search once by hand.
- [ ] After that: one email a day with the best new jobs.
- [ ] Version 3, decided on 1 January 2027: it starts now. The 20-job check and the PDF check wait for my real CV.

## The 20-job check

This check was done for me on 31 December 2026. I did not do it by hand myself, as the plan says, so I should still look at a few jobs. For each job, the original post was compared with the app: is it a student software job, and are the hours and the German level right? All 60 posts could be opened.

| Group | Fully right | Wrong |
| --- | --- | --- |
| 1 | 16 of 20 | Not software: E/E project management (Rheinmetall), chip factory assistant and display testing (Bosch), electrical engineering and automation (b.offshore) |
| 2, other jobs after the first fixes | 16 of 20 | Not software: vehicle safety database (Honda), website texts (BSH), AI marketing and sales (BearingPoint). German level: BearingPoint and SIGNAL IDUNA said "very good", the app guessed B2 |
| 3, other jobs after the second fixes | 18 of 20 | Not software: ventilation development (Ventomaxx). Hours: "15h/Wochen" was not understood (Bosch) |

The mistakes with a clear rule are fixed and have a test. Still in the list: b.offshore, Honda and BearingPoint, because their titles look like software jobs. Some AI and digitalization jobs are half office work, so read the tasks before applying.

## How I learn

I learn Python for the backend first, and JavaScript, TypeScript, React and Node.js after that. So each finished task gets one idea to learn, explained by comparing it with Python.

## Wishes for later

- **Job alert emails (later):** read the LinkedIn and Indeed job alerts from a separate mailbox, made only for them. Not started.
- **Version 3, after the app is online:** a save button for Chrome, so that one click saves the job page I have open.
- **After the last version, lessons:** explain step by step how each part was built and why, so that every part of the project can be explained. The decisions below are the material for it.

## Decisions

- **2026-12-31:** The repository is public, so API keys, my CV, phone number and real job data stay out of it.
- **2026-12-31:** No code style checker (ESLint) was added, to keep the setup small.
- **2026-12-31:** Next.js "Cache Components" is off to keep the code simpler to learn.
- **2026-12-31:** The app updates the database tables by itself when it starts. Checked on 1 January 2027: this stays, also on Vercel. Each update runs completely or not at all.
- **2026-12-31:** In `german_level`, "none" means German is not required, and empty means the post does not say.
- **2026-12-31:** When a post gives two different German levels or hours that don't fit together, the result is "unknown", not a guess.
- **2026-12-31:** "Intern" in a title also counts as an internship, and "native" or "Muttersprache" counts as C2.
- **2026-12-31:** A deadline counts only when the post gives the year. Dates like 01/02/2027 are skipped because they can mean two different days.
- **2026-12-31:** Arbeitnow also lists jobs in the Netherlands, France, the UK and Switzerland. Jobs that are clearly outside Germany are not saved. Jobs with an unclear place are saved.
- **2026-12-31:** Arbeitnow says "remote: false" for almost every job, so we save that as "not stated".
- **2026-12-31:** All jobs in Germany are saved, not only student jobs. The jobs list will filter them, and full-time mode needs the others later.
- **2026-12-31:** The post is shown as plain headings, paragraphs and lists. Its HTML is never put on the page, so scripts in a post can't run. No extra library is needed for this.
- **2026-12-31:** shadcn/ui is not used. Normal form fields with Tailwind were enough for Version 1.
- **2026-12-31:** The database has one extra column, `jobs.main_job_id`. It links a copy of a job to the main one.
- **2026-12-31:** The job type can also come from the source's own field, such as "Working Student" on Lever, when the title does not say it.
- **2026-12-31:** Filters for hours and German level keep jobs that don't state them, because they may fit.
- **2026-12-31:** After each fetch, the saved Arbeitnow posts are read again. So a better reading rule also corrects older jobs.
- **2026-12-31:** All Arbeitnow pages are read (17 today, 20 at most), not only 5 as planned. New jobs can be on any page, so stopping early missed some.
- **2026-12-31:** The starter list has 40 companies. Most of the new ones had an open student job in software, data or AI on this day. Some of these posts are several years old and may be kept open all the time, so check the date.
- **2026-12-31:** A post can be translated to English on the job page. The browser does it on the computer (Translator API in Chrome and Edge), so it is free and the text is not sent to a service. The original text stays available.
- **2026-12-31:** Arbeitsagentur, the job board of the state job agency, is a source. The app uses the same address as the agency's website. It is not an official offer for other apps and no clear permission was found, so it can stop working. The app asks for one page per second at most.
- **2026-12-31:** The agency lists about 3,500 working student jobs without their texts. A text costs one request, so the app loads it only for student software jobs that are new or changed, 150 per run at most.
- **2026-12-31:** Adzuna was built and removed again. A new key has only 25 test calls, and one fetch used 2 to 10. More calls need a plan and a payment card.
- **2026-12-31:** workingstudentjobs.de takes its place. It [offers its list to apps](https://www.workingstudentjobs.de/developers) for free, without a key, 60 requests a minute. One fetch needs about 5 requests for about 1,400 tech jobs. Each job must link to the address it sends, and the list must not become a second job website. It sends facts and no text. It collects jobs from other websites, such as LinkedIn, by itself. Checked again on 1 January 2027: its rules allow every app except a competing job board, and this app is private, so nothing stops it behind a login.
- **2026-12-31:** A job from the agency or workingstudentjobs.de is closed when it is missing in two good runs, the same as for companies.
- **2026-12-31:** "Entwicklung" and "Engineering" alone are not enough for a software job any more, because the agency has many car and machine jobs with these words.
- **2026-12-31:** SmartRecruiters is read for a few very big companies. Only student software jobs are loaded there, because each text costs one request. SmartRecruiters' guide mentions a key, but its public job lists open without one.
- **2026-12-31:** Workday (Airbus, ZEISS) was built, tried and removed. Its website answers a browser but refuses the app from the first request on (error 429). Pretending to be a browser would go around that block, so the app doesn't do it.
- **2026-12-31:** A job older than 60 days is left out of the list, the count and the city page. Jobs you applied to, saved or pasted always stay. The day the job was posted counts.
- **2026-12-31:** LinkedIn and Indeed are not read by the app, because their rules don't allow it. The app opens your search there, and you paste the jobs you like.
- **2026-12-31:** "Sort by best score" comes with the scores in Version 2.

- **2026-12-31:** Data model: the yes/no column `is_remote` became `workplace` with three values: `remote`, `hybrid` and `onsite`. Empty means the post does not say it. The jobs list can filter by all four. Two migrations copy the old values first and then drop the old column. "Mobile work" and "home office possible" count as hybrid, because the office is still part of the job.
- **2026-12-31:** workingstudentjobs.de says "onsite" too often. I compared 31 of its on-site jobs with the original posts we also have: 2 were on-site, 9 were hybrid or remote, and 20 did not say it. So its "onsite" is saved as "not stated".
- **2026-12-31:** When a new migration file arrives while the app runs, the app updates the open database by itself. No restart is needed.
- **2026-12-31:** New look: one dark bar, blue for everything you can press, yellow for the most important number, and white cards. All colors are in `src/app/globals.css`, and the shared buttons, fields and cards are in `src/components/styles.ts`, so one change there changes every screen.
- **2026-12-31:** The jobs list has its filters beside it. "Posted" and "Workplace" are plain links with the number of jobs next to each choice, so I see the result before I press, the filter stays in the page address, and the back button works. The other filters are menus with one button.
- **2026-12-31:** Every job shows how old the post is. Yellow means 3 days or less. When a post has no date, the app says "Found" and uses the day it first saw the job.
- **2026-12-31:** Job lists on GitHub are used in two ways. The jobs of `wiks-sq/europe-tech-internships-2027` are read on every fetch, because its license (CC BY 4.0) allows it with a link. From this and two other lists I took 28 companies to follow directly, because their own pages also give the whole text. Not used: lists without a license, and lists that take their jobs from LinkedIn, Indeed or Adzuna.

- **2026-12-31:** Version 1 is finished. "Show in English" works in Chrome.
- **2026-12-31:** Master CV: one table (`cv_items`) for all parts. `src/lib/cv.ts` says for each part which fields it has and which ones it needs, and the page, the form and the checks all read it. I added one column to the plan, `level`, so that a language level is never hidden in a text.
- **2026-12-31:** Months are saved as text such as `2026-10`, because a CV has no days. This text also sorts in the right order.
- **2026-12-31:** Name, phone and email are not on the CV page yet. They come with the PDF, and they are never sent to the AI.
- **2027-01-01:** CV upload works without AI: free, and the file never leaves the computer. It uses fixed rules (headings, dates, words such as "University"), so an unusual CV needs more corrections. That is why nothing is saved before I have checked it. The file itself is not saved.
- **2027-01-01:** New library: `unpdf` (free, MIT license), because a PDF is too complicated to read without one. Word files are read with the XML library that was already here.
- **2027-01-01:** The upload never guesses a language level. "Fluent" can mean B2 or C2, so I choose it myself. The name, contact details and references are left out.
- **2027-01-01:** CV dates can be only a year (`2022`), because many CVs don't name the month.
- **2027-01-01:** Only free tools. The plan wanted a paid AI for Version 2. I decided against it, so fixed rules compare the jobs with my CV. This misses skills written in unusual words, but it costs nothing, and my CV never leaves the computer.
- **2027-01-01:** The points follow section 9 of the plan. The one change: "experience" counts how many of the job's skills are shown in a project or job of mine, because rating it needs an AI.
- **2027-01-01:** A job gets at most 40 when it needs German two levels above mine, more hours than I have, or a city I don't want. A guessed German level never does this.
- **2027-01-01:** Related skills count: Django includes Python (full points), MySQL is close to PostgreSQL (half points). The lists are in `src/lib/match.ts`. The page never says that I have a skill that is not in my CV.
- **2027-01-01:** When a post names fewer than three skills, the missing ones count a quarter. Otherwise a post that only says "Python" would always be at the top.
- **2027-01-01:** Scores are not saved. They are worked out when a page opens, so they are right as soon as I change my CV or settings.
- **2027-01-01:** Tailoring, the letter and the post helper work with fixed rules, not with AI, so they are free. They can choose, sort and check, but they can't write new sentences. I write those myself, and the app checks them.
- **2027-01-01:** The CV for a job is saved as a copy. When the master CV changes later, the app says that the saved one is old.
- **2027-01-01:** German texts are saved with the last German CV and used again for the next job, so each text is translated once. The translation runs in Chrome or Edge on the computer.
- **2027-01-01:** In the English CV, job titles and names can't be changed. In the German CV they can be translated. The app can't check if a translated title is right, so I have to read it.
- **2027-01-01:** New library: @react-pdf/renderer (free, MIT license), as planned. It makes the PDF.
- **2027-01-01:** The board uses the drag and drop of the browser, without a library. It doesn't work on phones, so each card also has the status menu.
- **2027-01-01:** On a phone, the menu bar has room for six pages. The board took the place of Cities, which is now linked on the home page.
- **2027-01-01:** The CV names a work permit only when I chose one that I have. "140 full or 280 half days" is the yearly rule for students from outside the EU ([official page](https://www.make-it-in-germany.com/en/study-vocational-training/studying-in-germany/work)).
- **2027-01-01:** The match score knows more similar skills, such as Docker and Kubernetes or SQL and PostgreSQL. A similar skill counts half. A skill that includes the other one, such as React and JavaScript, counts fully.
- **2027-01-01:** A photo and a birth date are not in the CV. They are optional in Germany.

- **2027-01-01:** The daily search fails, and GitHub sends an email, when a job board can't be read or more than half of the companies fail. One broken company is normal and shows on the Companies page.
- **2027-01-01:** The repository is public, so everybody can read the log of the daily search. It prints only numbers and the names of the job boards.
- **2027-01-01:** The daily search starts with `tsx`, a free tool that runs a TypeScript file directly. drizzle-kit already installed it, and now it is listed in `package.json` too.

## Problems

- GitHub turns off the schedule of a public repository after 60 days without a new commit. The start page shows when the last search ran, and the button on GitHub turns it on again.
- CV upload can't read a scanned CV (a picture has no text) or the old `.doc` format. The app says what to do then.
- Arbeitnow has few student software jobs: 5 pages (one week) had 39 student jobs, and most were in marketing, HR or finance. The company pages in tasks 8 and 9 should add more.
- neXenio and insideM2M (Recruitee) had no open jobs on 31 December 2026. Barra Technologies (Personio) had no public job list, so it is not in the starter list.
- "AI", "cloud" and "mobile" in a marketing or sales title no longer count as software. "Data" still does.
- The first real runs had mistakes in the job type, German level, hours and city. They were found by comparing student jobs with their posts, and the wordings are now tests.
- `npm install` reports 4 moderate warnings. They come from drizzle-kit, a tool used only while developing, and are about a development server that this project does not run. Don't use `npm audit fix --force`: it installs a very old version.
- The development server crashed once on Windows with "task is missing in memory or persistent storage". This is a bug in the cache that Turbopack (the Next.js build tool) keeps on disk ([issue 103265](https://github.com/vercel/next.js/issues/103265)). That cache is now off in `next.config.ts`. If the crash returns, stop the app and delete the `.next` folder. The saved jobs are in `data`, so they are safe.
