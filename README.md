# FinPilot

A personal finance app for tracking transactions, budgets, savings goals and recurring
payments, with a cash flow forecast, rule-based insights and an explainable financial
health score. Available in Turkish and English, in light and dark themes.

There is no backend yet: a mock API runs in the browser (MSW) and keeps demo data in
`localStorage`, so the app is fully usable and every change survives a reload.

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

## Tech stack

| Area      | Tools                                                  |
| --------- | ------------------------------------------------------ |
| Framework | Next.js 16 (App Router), React 19, TypeScript (strict) |
| Styling   | Tailwind CSS 4, lucide-react icons                     |
| Data      | TanStack Query, Zod, React Hook Form                   |
| Charts    | Recharts                                               |
| Mock API  | MSW (in the browser and in tests)                      |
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
  `utils` folders, with no UI code. The mock API handlers are thin wrappers around them.
- **Translations are typed.** The English dictionary defines the shape and the Turkish one
  must provide every key, so a missing translation fails the type check.
- **CSV export is protected against formula injection.** Free-text cells that start with
  `=`, `+`, `-` or `@` get a leading apostrophe so spreadsheets show them as text, and import errors are reported per row.

## Getting started

Requires Node.js 24 or later.

```bash
npm install
npm run dev
```

Open http://localhost:3000. You are redirected to `/tr` or `/en` based on your browser
language. Use **Reset demo data** in the sidebar to start over.

To turn the mock API off (for example once a real backend exists), build with
`NEXT_PUBLIC_API_MOCKING=disabled`.

## Scripts

| Command                           | What it does                         |
| --------------------------------- | ------------------------------------ |
| `npm run dev`                     | Start the development server         |
| `npm run build`                   | Production build                     |
| `npm test`                        | Run the test suite once              |
| `npm run test:watch`              | Run tests in watch mode              |
| `npm run typecheck`               | Generate route types, then run `tsc` |
| `npm run lint`                    | ESLint                               |
| `npm run format` / `format:check` | Prettier                             |

Every pull request runs `format:check`, `lint`, `typecheck`, `test` and `build` in CI.

## Project structure

```
src/
  app/[lang]/     routes, one folder per screen, under /tr and /en
  features/       one folder per domain: components, hooks, schemas, services, utils
  lib/finance/    pure finance logic: money, dates, budgets, goals, forecast, health score
  i18n/           locale config, dictionaries, message translation
  mocks/          MSW handlers, demo seed data, localStorage-backed store
  components/     shared UI and the app shell
  proxy.ts        redirects paths without a language to /tr or /en
```

## Mock API

| Endpoint                                                                                     | Methods                            |
| -------------------------------------------------------------------------------------------- | ---------------------------------- |
| `/api/transactions`                                                                          | GET (filters and pagination), POST |
| `/api/transactions/:id`                                                                      | PUT, DELETE                        |
| `/api/transactions/import`                                                                   | POST                               |
| `/api/budgets`, `/api/goals`, `/api/recurring`                                               | GET, POST                          |
| `/api/budgets/:id`, `/api/goals/:id`, `/api/recurring/:id`                                   | PUT, DELETE                        |
| `/api/goals/:id/contributions`                                                               | POST                               |
| `/api/categories`, `/api/dashboard/summary`, `/api/insights`, `/api/health`, `/api/forecast` | GET                                |

The mock intercepts requests made from the browser only. Server Components do not call
the API; data is fetched on the client with TanStack Query.
