# FinPilot

**[Live demo → finpilot-inky.vercel.app](https://finpilot-inky.vercel.app)** · no sign-up
needed, the demo runs on sample data in your browser.

![FinPilot dashboard](docs/screenshots/dashboard-light.png)

A personal finance app for tracking transactions, budgets, savings goals and recurring
payments, with a cash flow forecast, rule-based insights and an explainable financial
health score. Available in Turkish and English, in light and dark themes.

Sign up with an email and password and your data is stored in Postgres, available on any
device. Or choose **Try the demo** on the sign-in page: the same API then runs in the
browser on sample data, with no account.

<table>
  <tr>
    <td width="50%"><img src="docs/screenshots/dashboard-dark.png" alt="Dashboard in dark mode"></td>
    <td width="50%"><img src="docs/screenshots/transactions.png" alt="Transactions with filters"></td>
  </tr>
</table>

<p align="center">
  <img src="docs/screenshots/mobile-dashboard.png" alt="Dashboard on a phone" width="260">
  &nbsp;
  <img src="docs/screenshots/mobile-transactions.png" alt="Transactions on a phone, dark mode" width="260">
</p>

## Features

- **Transactions:** filter by type, category, date range and text; paginate; add, edit and
  delete; import and export CSV.
- **Dashboard:** monthly income, expenses and net balance, an income vs. expense chart
  and top spending categories.
- **Budgets:** a monthly limit per category, a warning at 80% and an alert when exceeded.
- **Savings goals:** progress, the monthly amount still needed, and contributions.
- **Recurring payments:** rent, salary and subscriptions, with correct month-end handling
  (a payment due on 31 January next falls on 28 February).
- **Insights:** rules that flag budgets near or over their limit, spending spikes,
  a low savings rate, goals that are behind and payments that are due or overdue.
- **Health score (0–100):** five weighted components (savings 30, emergency fund 25,
  budgets 20, stability 15, bills 10). Each point shown comes with its reason, and
  components without enough data are left out instead of counted as bad.
- **Cash flow forecast:** 30, 60 and 90 days ahead, in a base and a conservative scenario.
- **Turkish and English:** under `/tr` and `/en`, including validation messages, category
  names, money and date formats.
- **Light, dark and system themes:** applied before the first paint.
- **Accounts:** sign-up, sign-in and sign-out; every user sees only their own data.
- **Password reset and email verification:** a reset link valid for 1 hour that signs
  out every device, and a verification link sent on sign-up. Verification is asked
  for with a banner, not required, so a new account works at once. Emails go out in
  the language of the page that asked for them.

## Tech stack

| Area      | Tools                                                  |
| --------- | ------------------------------------------------------ |
| Framework | Next.js 16 (App Router), React 19, TypeScript (strict) |
| Styling   | Tailwind CSS 4, lucide-react icons                     |
| Data      | TanStack Query, Zod, React Hook Form                   |
| Charts    | Recharts                                               |
| Backend   | Next.js Route Handlers                                 |
| Auth      | Better Auth (email and password)                       |
| Database  | PostgreSQL with Drizzle ORM (PGlite locally)           |
| Demo mode | MSW (the same API in the browser)                      |
| Testing   | Vitest, Testing Library, jsdom                         |
| Quality   | ESLint, Prettier, GitHub Actions                       |

## Design decisions

- **Money is an integer number of kuruş.** `12550` means ₺125.50. User input is parsed as
  text, never with `parseFloat(x) * 100`, and more than two decimals is rejected rather
  than silently rounded.
- **Dates are calendar days, not timestamps.** A `CalendarDate` is a validated
  `"YYYY-MM-DD"` string. Using `Date` objects could shift a 31 October transaction into
  November in a UTC+3 time zone.
- **Schemas are the single source of truth.** Types are derived from Zod schemas with
  `z.infer`, and anything from outside (forms, API responses, CSV) is validated at
  runtime. The form schema and the API schema are separate: the form takes the text the
  user typed, the API stores kuruş.
- **Business rules are pure functions.** Budget usage, goal progress, recurrence, the
  forecast, insights and the health score live in `src/lib/finance` and the feature
  `utils` folders, with no UI code. The API routes are thin wrappers around them.
- **One API, two stores.** Every endpoint is a plain function over a storage interface
  (`src/server/api`). On the server it gets a Postgres store for the signed-in user; in
  the demo, MSW serves the same functions with a `localStorage` store. Validation and
  business rules cannot drift between the two.
- **Every query is scoped to its owner.** The Postgres store adds the user id to every
  statement, so another user's record is simply "not found". Tests check this both on
  the store and end to end with real sessions.
- **"Today" is a day in Istanbul.** The server computes it in `Europe/Istanbul`, so at
  01:00 local time it is not still yesterday on a UTC server.
- **Translations are typed.** The English dictionary defines the shape and the Turkish one
  must provide every key, so a missing translation fails the type check.
- **CSV export is protected against formula injection.** Free-text cells that start with
  `=`, `+`, `-` or `@` get a leading apostrophe so spreadsheets show them as text, and import errors are reported per row.

## Getting started

Requires Node.js 24 or later. No database to install: locally the app uses PGlite, a
Postgres that runs inside Node and keeps its files in `.data/`.

```bash
npm install
cp .env.example .env.local   # then set BETTER_AUTH_SECRET (see the file)
npm run dev
```

Open http://localhost:3000, create an account or try the demo. In the demo, **Reset demo
data** in the sidebar starts it over.

### Environment variables

| Variable                  | Needed       | What it is                                                                                                                                                                                               |
| ------------------------- | ------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `BETTER_AUTH_SECRET`      | Always       | Signs session cookies. A long random string.                                                                                                                                                             |
| `DATABASE_URL`            | For accounts | Postgres connection string. A Neon-prefixed name (`STORAGE_DATABASE_URL`, `*_POSTGRES_URL`) also works. Unset locally: PGlite in `.data/` is used. A production build without it is a demo for everyone. |
| `BETTER_AUTH_URL`         | Optional     | The public URL. Without it, `localhost` and `*.vercel.app` are accepted.                                                                                                                                 |
| `RESEND_API_KEY`          | For email    | [Resend](https://resend.com) API key. With `EMAIL_FROM`, turns on password reset and verification emails in production. In development the links are printed to the terminal instead.                    |
| `EMAIL_FROM`              | For email    | Sender, e.g. `FinPilot <no-reply@your-domain.dev>`. Its domain must be verified in Resend.                                                                                                               |
| `NEXT_PUBLIC_API_MOCKING` | Optional     | `enabled`: demo only, no backend. `disabled`: hide the demo.                                                                                                                                             |

### Deploying to Vercel

1. In the Vercel project, add a Postgres database (Storage → Neon) and connect it to
   the **Production** and **Preview** environments. This sets `DATABASE_URL` (or
   `<PREFIX>_DATABASE_URL` if a prefix was chosen; both are found).
2. Add `BETTER_AUTH_SECRET` under Settings → Environment Variables.
   Optionally add `RESEND_API_KEY` and `EMAIL_FROM` for password reset and email
   verification; without them those features are hidden.
3. Deploy. The `vercel-build` script applies the migrations in `drizzle/` before
   building; the build log shows `[db:migrate] Database is up to date.` If it says no
   database URL was found instead, the database is not connected to that environment,
   and the site is built as a demo for everyone.

## Scripts

| Command                           | What it does                            |
| --------------------------------- | --------------------------------------- |
| `npm run dev`                     | Start the development server            |
| `npm run build`                   | Production build                        |
| `npm test`                        | Run the test suite once                 |
| `npm run test:watch`              | Run tests in watch mode                 |
| `npm run typecheck`               | Generate route types, then run `tsc`    |
| `npm run lint`                    | ESLint                                  |
| `npm run format` / `format:check` | Prettier                                |
| `npm run db:generate`             | Write a migration after a schema change |
| `npm run db:migrate`              | Apply migrations to `DATABASE_URL`      |

Every pull request runs `format:check`, `lint`, `typecheck`, `test` and `build` in CI.

## Project structure

```
src/
  app/[lang]/     routes, one folder per screen, under /tr and /en
  features/       one folder per domain: components, hooks, schemas, services, utils
  lib/finance/    pure finance logic: money, dates, budgets, goals, forecast, health score
  i18n/           locale config, dictionaries, message translation
  server/api/     the API: routes, router, storage interface
  server/db/      Drizzle schema, connection, Postgres store
  server/auth.ts  Better Auth setup
  app/api/        Next route handlers: /api/auth and every other /api path
  mocks/          the demo: MSW wiring, sample data, localStorage store
  components/     shared UI and the app shell
  proxy.ts        adds the language to the URL; sends visitors without a session to sign in
drizzle/          SQL migrations
```

## API

Every endpoint needs a session (401 otherwise) and returns only the signed-in user's
data. In the demo, the same endpoints are answered in the browser.

| Endpoint                                                                                     | Methods                            |
| -------------------------------------------------------------------------------------------- | ---------------------------------- |
| `/api/transactions`                                                                          | GET (filters and pagination), POST |
| `/api/transactions/:id`                                                                      | PUT, DELETE                        |
| `/api/transactions/import`                                                                   | POST                               |
| `/api/budgets`, `/api/goals`, `/api/recurring`                                               | GET, POST                          |
| `/api/budgets/:id`, `/api/goals/:id`, `/api/recurring/:id`                                   | PUT, DELETE                        |
| `/api/goals/:id/contributions`, `/api/recurring/:id/pay`                                     | POST                               |
| `/api/categories`, `/api/dashboard/summary`, `/api/insights`, `/api/health`, `/api/forecast` | GET                                |

Sign-up, sign-in and sign-out are under `/api/auth` (Better Auth). Data is fetched on the
client with TanStack Query.
