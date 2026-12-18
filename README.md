# Mei's Café stamp card

A practice repository for Niagawan trainees. All the names, phone numbers and receipts in it are made up.

## The story

Mei's Café has used NiagaPos Pro since Day 4. Mei wants her regulars to come back more often. She used to give them a paper stamp card: one stamp per order, and after 10 stamps the next drink is free. But cards got lost, and some had stamps nobody gave.

This app is her digital stamp card, used at the counter on a tablet or laptop. Your lead tells you what Mei wants next.

## What it does

- **Counter**: pick who is on duty, find a regular by phone number or add a new one, and see their loyalty card.
  - **Add a stamp** for every paid order. Staff type the NiagaPos Pro receipt number; one receipt gives one stamp.
  - **Give the free drink** when the card is full; the card starts again from 0.
  - **Undo the last stamp** within 5 minutes, with a reason, when it was given by mistake.
- **Regulars**: search by name or phone, show active or deactivated regulars, sort by name, most stamps or newest, and page through them. Edit a regular's name and phone, or deactivate and reactivate them. A deactivated regular is kept, but can't collect stamps.
- **Today**: stamps given today, free drinks given today, and active regulars.
- **Settings**: the café's name, and how many stamps earn the free drink (5 to 20, 10 by default).

Every stamp, free drink and undo is recorded as an event with the staff member on duty; a stamp also keeps its receipt number. The data lives in the server's memory, so it starts again from the sample data every time the server restarts.

## Quick start

You need Node.js 20 or later (`node -v`; `.nvmrc` says 20).

```
npm ci
npm start
```

Then open http://localhost:3000. Use `PORT=3001 npm start` for another port.

## Scripts

| Script           | What it does                                                |
| ---------------- | ----------------------------------------------------------- |
| `npm start`      | Starts the server.                                          |
| `npm run dev`    | Starts the server and restarts it when a file changes.      |
| `npm test`       | Runs every test (`node --test`).                            |
| `npm run lint`   | ESLint, then a Prettier check. CI runs this.                |
| `npm run format` | Formats every file with Prettier and fixes what ESLint can. |

## Folder structure

```
src/
  server.js                       starts the app: real clock, sample data, port
  app.js                          builds the services and the Express app: API, static files, error handler
  clock.js                        "now" and the date in Malaysia
  errors.js                       AppError and the JSON error shape
  validation.js                   checks every request body, query and path
  routes/regulars.js              /api/regulars: regulars and their cards
  routes/cafe.js                  /api/staff, /api/settings, /api/dashboard
  routes/handle.js                runs async handlers
  services/regular-service.js     finding, listing, adding, editing, deactivating regulars
  services/card-service.js        stamps, the free drink, undo
  services/card-rules.js          the stamp card rules, no I/O
  services/staff-service.js       counter staff
  services/settings-service.js    the café's settings
  services/dashboard-service.js   today's counts
  repositories/                   data access (in memory): regulars, events, staff, settings
  data/seed.js                    the sample staff, regulars and their stamps
public/
  index.html, styles.css          the four pages and the card artwork (inline SVG)
  js/main.js                      starts the app, the page tabs, the staff on duty
  js/counter.js, regulars.js, today.js, settings.js   one module per page
  js/stamp-card.js                draws the stamp slots
  js/api.js                       calls the API
  js/ui.js                        messages, busy state
test/
  unit/                           rules, validation and services, no HTTP
  api/                            the real app on a random port, over HTTP
  helpers/                        a movable clock, test data, assertions
docs/architecture.md              how the layers fit together
```

## Architecture

Every request goes through three layers, each with one job:

```
browser ──HTTP/JSON──▶ routes ──▶ services ──▶ repositories ──▶ memory
                        │           │
                 validation.js   card-rules.js, clock.js
```

- **Routes** read the request, validate it with `validation.js`, call one service function and send JSON. No rules.
- **Services** hold the business rules and decide what's allowed. They get the repositories and the clock passed in, so tests can use their own.
- **Repositories** are the only code that touches storage.

More in [docs/architecture.md](docs/architecture.md).

## API

Every response is JSON. A failure always has one shape, with an HTTP status code:

```json
{
  "error": {
    "code": "receipt_already_used",
    "message": "Receipt R-1042 already gave a stamp.",
    "details": []
  }
}
```

| Method | Path                            | Body                                          | Success                                                                 | Errors                                                                                                          |
| ------ | ------------------------------- | --------------------------------------------- | ----------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------- |
| GET    | `/api/health`                   |                                               | 200 `{ status: "ok" }`                                                  |                                                                                                                 |
| GET    | `/api/regulars`                 | query: `search, status, sort, page, pageSize` | 200 `{ regulars, page, pageSize, pageCount, total }`                    | 400 `validation_failed`                                                                                         |
| GET    | `/api/regulars/lookup?phone=…`  |                                               | 200 `{ regular }`                                                       | 400 `validation_failed`, 404 `regular_not_found`                                                                |
| POST   | `/api/regulars`                 | `{ name, phone }`                             | 201 `{ regular }`                                                       | 400 `validation_failed` / `invalid_json`, 409 `phone_taken`                                                     |
| GET    | `/api/regulars/:id`             |                                               | 200 `{ regular }`                                                       | 400, 404 `regular_not_found`                                                                                    |
| PATCH  | `/api/regulars/:id`             | `{ name?, phone? }`                           | 200 `{ regular }`                                                       | 400, 404, 409 `phone_taken`                                                                                     |
| POST   | `/api/regulars/:id/deactivate`  |                                               | 200 `{ regular }`                                                       | 404, 409 `already_inactive`                                                                                     |
| POST   | `/api/regulars/:id/reactivate`  |                                               | 200 `{ regular }`                                                       | 404, 409 `already_active`                                                                                       |
| POST   | `/api/regulars/:id/stamps`      | `{ receiptNo, staffId }`                      | 200 `{ regular }`, one stamp more                                       | 400, 404 `regular_not_found` / `staff_not_found`, 409 `regular_inactive` / `receipt_already_used` / `card_full` |
| POST   | `/api/regulars/:id/stamps/undo` | `{ staffId, reason }`                         | 200 `{ regular }`, one stamp less                                       | 400, 404, 409 `nothing_to_undo`                                                                                 |
| POST   | `/api/regulars/:id/free-drink`  | `{ staffId }`                                 | 200 `{ regular }`, back at 0                                            | 400, 404, 409 `free_drink_not_ready`                                                                            |
| GET    | `/api/staff`                    |                                               | 200 `{ staff: [{ id, name }] }`                                         |                                                                                                                 |
| GET    | `/api/settings`                 |                                               | 200 `{ settings: { cafeName, stampsForFreeDrink } }`                    |                                                                                                                 |
| PUT    | `/api/settings`                 | `{ cafeName, stampsForFreeDrink }`            | 200 `{ settings }`                                                      | 400 `validation_failed`                                                                                         |
| GET    | `/api/dashboard/today`          |                                               | 200 `{ today: { date, stampsGiven, freeDrinksGiven, activeRegulars } }` |                                                                                                                 |

The list query: `search` (name or phone), `status` (`active`, `inactive` or `all`; default `active`), `sort` (`name`, `stamps` or `newest`; default `name`), `page` (from 1) and `pageSize` (1 to 50, default 10). A receipt number is up to 30 letters, digits and dashes.

A regular looks like this:

```json
{
  "id": "6f1c…",
  "name": "Aisyah",
  "phone": "011-2000 1001",
  "active": true,
  "stamps": 7,
  "stampsForFreeDrink": 10,
  "slots": [true, true, true, true, true, true, true, false, false, false],
  "status": "7 of 10",
  "canGiveFreeDrink": false,
  "canUndoLastStamp": false,
  "createdAt": "2026-11-02T03:15:00.000Z"
}
```

## Coding conventions

- **Names**: camelCase for variables and functions, PascalCase for classes, UPPER_SNAKE_CASE for constants, kebab-case file names. Error codes are snake_case. Whole words, no abbreviations.
- **One responsibility per module**: routes don't hold rules, services don't read requests or touch storage directly, repositories hold no rules, and in the browser only `api.js` calls `fetch`.
- **Errors**: throw an `AppError` (`validationError`, `notFound`, `conflict` in `src/errors.js`). Never send an error response by hand; the error handler in `app.js` does it.
- **Time**: never call `new Date()` in rules. Use the clock passed to the service.
- **Events are history**: never change or delete one. An undo is a new event.
- **Comments**: one short comment above each function saying what it does.
- **Tests**: rules, validation and services in `test/unit/`, HTTP behaviour in `test/api/`. Name a test by the behaviour it checks. A change to a rule comes with a test.

## How to contribute

1. Branch from `main`: `git switch -c feature/short-name` (or `fix/short-name`).
2. Make the change with its tests. Run `npm run lint` and `npm test` until both pass.
3. Commit in small steps with clear messages, push, and open a pull request.
4. CI (GitHub Actions) runs lint and tests on every push and pull request. Merge only when it's green.
