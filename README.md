# Job Finder

A web app that finds working student (Werkstudent) software jobs in Germany and tracks applications.

**Status:** Version 1 is being built. See [PROGRESS.md](PROGRESS.md) for what is finished.

## Run it on your computer

You need [Node.js](https://nodejs.org) 22.12 or newer (24 or 26 is best).

```
npm install
npm run dev
```

Then open http://localhost:3000. Press Ctrl + C to stop the app.

Your jobs are saved in the `data` folder on your computer. Run the app in one window only, because this database can't be opened twice.

## Run the tests

```
npm test
```

## Built with

Next.js, React, TypeScript, Tailwind CSS, PostgreSQL (PGlite on your own computer), Drizzle ORM and Vitest.
