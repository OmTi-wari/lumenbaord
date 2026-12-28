# Service contracts

The source of truth is `src/services/types.ts`. Components import `services` from `@/services`; `src/services/index.ts` is the only place that picks an implementation. Every call returns a promise unless noted.

| Service      | Calls                                                                                                     | Notes                                                                |
| ------------ | --------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------- |
| `identity`   | `getSession()`, `signInDemo(profile)`, `signOut()`                                                        | Session is `guest`, `expired` or `learner`                           |
| `courses`    | `getSuggestedProblem()`, `list()`                                                                         | A course lists its board IDs                                         |
| `boards`     | `createFromQuestion(input)`, `createBlank()`, `list()`, `get(id)`, `getResumable()`                       | `get` returns `null` when unknown; `list` is newest first            |
| `documents`  | `load(board)`, `save(doc, storedRevision)`, `saveViewport(id, view)`, `takeAll()`, `restoreAll(snapshot)` | `save` fails with `conflict` when the stored revision differs        |
| `sources`    | `attach({ name, size })`                                                                                  | Receives the name and size only                                      |
| `tutoring`   | `open(boardId)`, `respond(request)`                                                                       | Returns a whole turn as data; the app plays it and can stop it       |
| `checks`     | `checkStep(request)`, `listForBoard(id)`                                                                  | `listForBoard` has no screen yet                                     |
| `review`     | `get(id)`, `getHint(id)`, `submit(id, answer)`, `listDue()`                                               | The answer is compared only in `submit`; `listDue` has no screen yet |
| `usage`      | `get()`                                                                                                   | `minutesRemaining` is `null` when there is no limit                  |
| `billing`    | `listPlans()`                                                                                             | `priceLabel` is `null` until decided                                 |
| `connection` | `get()`                                                                                                   | `online` or `offline`                                                |
| `demo`       | `listStates()`, `select(id)`                                                                              | Synchronous. Remove with the Demo bar                                |

## Errors

A failed call throws `ServiceError` with one of these codes. `src/lib/service-problem.ts` puts the first four into words.

| Code         | Means                                                    | What the learner sees                                                       |
| ------------ | -------------------------------------------------------- | --------------------------------------------------------------------------- |
| `offline`    | No connection                                            | “You’re offline, so…” and Try again                                         |
| `timeout`    | No answer in time                                        | “That took too long, so…”; the step stays Unverified                        |
| `signed-out` | Sign-in expired                                          | Sign in again, then back to the same board                                  |
| `no-minutes` | No tutoring time left                                    | See pricing. Drawing, saving and checking still work                        |
| `invalid`    | The request can't be accepted, such as an empty question | The field's own message                                                     |
| `storage`    | This device couldn't store or read the board             | “Not saved”, Try again and Export a copy; or a full-page message on opening |
| `conflict`   | A newer copy was saved elsewhere                         | Load newer board and Export a copy                                          |

## Rules a real implementation must keep

- A failed or late check never returns `verified`.
- The answer to a review is never sent to the browser before submission.
- A turn is cancelled by the app. If turns become a live stream, stop reading it on Stop and drop anything that arrives later.
- `verified` for a step means it matched a known line. The label says “demo”; change it only when checking is real.
