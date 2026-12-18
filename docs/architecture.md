# Architecture

## Layers

```
            ┌───────────────────────────────────────────────────┐
 browser ──▶│ routes/          HTTP in, JSON out                 │
            │   │ validation.js   checks the input               │
            │   ▼                                                │
            │ services/        the rules                         │
            │   │ card-rules.js   pure card rules                │
            │   │ clock.js        now, the date in Malaysia      │
            │   ▼                                                │
            │ repositories/    storage: regulars, events,        │
            │                  staff, settings                   │
            └───────────────────────────────────────────────────┘
```

A request only ever moves down: a route never touches a repository, and a repository never decides anything.

## The services

| Service             | Owns                                                                       |
| ------------------- | -------------------------------------------------------------------------- |
| `regular-service`   | finding, listing, adding, editing, deactivating regulars; a regular's view |
| `card-service`      | stamps, the free drink, undoing a stamp                                    |
| `staff-service`     | the staff on duty                                                          |
| `settings-service`  | the café's name and the stamps needed for the free drink                   |
| `dashboard-service` | today's counts                                                             |

`createServices` in `app.js` builds them all from the repositories and the clock.

## One request, step by step

`POST /api/regulars/:id/stamps` with `{ receiptNo, staffId }`

1. `routes/regulars.js` checks `:id` and the body with `validation.js`.
2. It calls `cardService.addStamp(id, { receiptNo, staffId })`.
3. The service checks that the regular exists and is active, that the staff member is on the staff list, that the receipt hasn't given a stamp already, and that the card has room (`card-rules.js`, with the setting for how many stamps a card needs).
4. It saves the new stamp count and records a `stamp` event with the receipt number and the staff member.
5. It returns the regular as the API shows it, and the route sends it as `{ "regular": … }`.
6. If any step throws an `AppError`, the error handler in `app.js` sends `{ "error": { code, message, details } }` with the error's status.

## Dependencies are passed in

`createApp({ repositories, clock })` takes its dependencies as arguments. `server.js` passes the real clock and in-memory repositories filled with the sample data; the tests pass a movable clock and empty repositories. Nothing reads a global.

## The repositories

Any storage that offers the same functions can replace the in-memory ones, without changing the services.

| Repository | Functions                                                |
| ---------- | -------------------------------------------------------- |
| regulars   | `findById`, `findByPhone`, `listAll`, `insert`, `update` |
| events     | `add`, `listForRegular`, `listAll` (oldest first)        |
| staff      | `listAll`, `findById`, `insert`                          |
| settings   | `get`, `save`                                            |

An event is `{ id, regularId, type, at, staffId }`, where `type` is `stamp`, `free_drink` or `stamp_undone`. A stamp also has `receiptNo`; an undo has `undoesEventId` and `reason`. Events are never changed or deleted: `withoutUndone` in `event-repository.js` leaves out every undone stamp and its undo.

## Time

"Now" always comes from the clock, never from `new Date()` in a rule. Anything that depends on the calendar day uses `clock.malaysiaDate()`, so the café's day turns over at midnight in Kuala Lumpur, not at midnight UTC. Stored times (`createdAt`, `updatedAt`, an event's `at`) are ISO strings in UTC.

## Front end

Plain HTML, CSS and ES modules, no build step. `main.js` loads the settings and the staff, then shows the page named in the address (`#counter`, `#regulars`, `#today`, `#settings`). Each page has its own module. `api.js` is the only file that calls `fetch`. While a request runs, its area is marked `aria-busy` and its buttons are disabled; messages appear in a `role="status"` region.

The loyalty card is drawn by `stamp-card.js`: every filled slot gets the coffee-cup chop (an inline SVG symbol in `index.html`, roughened with an SVG ink filter) turned to its own angle; empty slots are dashed circles, and the last slot is the free drink. The slots list carries an `aria-label` such as "Stamps: 7 of 10", and every slot says whether it's stamped.
