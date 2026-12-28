# B5 — Accounts, binders and saved drafts

This is the first backend work order. The lesson tutor, review, usage and billing stay simulated in development. A production build does not return those demo successes.

## Contract mapping

The starter contracts were aligned with the types already in this repository.

| Starter | Repository today | Difference |
| --- | --- | --- |
| BoardDoc `boardId`, `courseId`, `sceneVersion`, `assetRefs[]` | `BoardDoc` has `id`, `schemaVersion`, `revision`, `updatedAt`, `objects` | Course membership lives on the board record, not inside BoardDoc. Assets are still name-and-size metadata. Viewport stays separate. |
| Object `kind` `equation` / `sourceClip`, `geometry`, `zIndex` | `math` / `clip`, `x`/`y`, `z` | Same objects, existing field names kept so saved boards stay readable. |
| LessonEvent | Scripted tutor turns and a local lesson record | Not stored on the server in B5. `GET /v1/lessons/:id/events` checks ownership, then returns unavailable. |
| CheckResult `incorrect` | `needs-correction` | UI label stays Needs correction. Pending stays a UI state (`checking`). |
| CheckResult `checkId`, `inputRevision`, `domain` | `lineId`, stored latex on the step, lesson detail | Real revision-bound checks belong to B7. |
| Error `{ code, message, retryable, requestId }` | `ServiceError` plus the new fields | Existing codes kept. Added `forbidden`, `not-found`, `unavailable`. |
| `POST /v1/guest-sessions`, boards, courses, claim | Implemented | Board contents remain in IndexedDB, namespaced per guest or account. Cloud document sync is B6. |

## Guest limits used for this slice

These were not agreed in the brief, so B5 uses explicit defaults:

- Guest session lasts 24 hours.
- A guest may keep 20 boards.
- A learner session lasts 14 days.
- A deleted board is tombstoned and stays deleted.
- Audience remains an adult learner pilot. No student files are uploaded.

## Setup

```sh
npm install
# optional: copy .env.example values into the shell
npm run dev
```

Development data is written to `.data/development/lumenboard.sqlite`. Staging must use `LUMENBOARD_ENV=staging` and `.data/staging`.

Backup and restore:

```sh
npm run backup
npm run restore -- .data/development/backups/<file>.sqlite
```

Rollback: stop the app, restore the previous SQLite backup, and redeploy the previous frontend build. The `001_init` migration is additive.

## What is unverified

- No real email or Google sign-in provider is connected. Development and staging use a local mailbox test double. No message is sent.
- The production Cloudflare worker has no durable store. `/v1` fails closed with `unavailable`.
- Live staging on a Node host was not deployed from this change.
- Board ink is still local to the browser. Another device can list the board record after sign-in, but not the drawing, until B6.

## Manual acceptance

1. Open `/`, start a board as a guest, draw a stroke, and confirm Your boards lists it.
2. Open Sign in, enter an email, send a code, and use the local test code. Confirm the same board opens and the stroke is still there.
3. Sign out, sign in as a second email, and confirm the first account’s board is not listed and its URL does not open.
4. Sign back in as the first email, delete the board, reload, and confirm it stays gone.
5. Create a binder, rename it, put a board in it, and confirm the board header shows that binder.
6. Confirm Check, tutor replies and pricing still behave as the development demo, and that a production preview of `/v1/session` does not invent a signed-in success.
