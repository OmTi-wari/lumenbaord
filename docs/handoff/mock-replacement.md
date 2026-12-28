# Mock replacement list

Swap `mockServices` in `src/services/index.ts`. Screens don't need to change for the services below.

| Order | Mock                | Lives in                                  | Replace with                                    | Watch for                                                              |
| ----- | ------------------- | ----------------------------------------- | ----------------------------------------------- | ---------------------------------------------------------------------- |
| 1     | Sign-in and session | `mock.ts`, `/sign-in`                     | Real accounts                                   | `signInDemo` must become real sign-in; the page offers demo names      |
| 2     | Board list          | `demo-store.ts` (localStorage)            | Stored boards per account                       | Offer to bring over boards made as a guest                             |
| 3     | Board contents      | `local-documents.ts` (IndexedDB)          | Server copy, keeping IndexedDB for offline work | Keep the revision check. Change the “On this device” wording           |
| 4     | Files               | `sources.attach`                          | Upload and storage                              | Only name and size exist today; ask permission before sending contents |
| 5     | Tutor               | `scripted-tutor.ts`, `fixtures/lesson.ts` | Live tutor                                      | Return `TutorTurn`, or extend the player for a stream                  |
| 6     | Step checking       | `scripted-tutor.ts`                       | Real math checking                              | Then remove “(demo)”                                                   |
| 7     | Review              | `scripted-tutor.ts`                       | Problems chosen for the learner                 | `reviewId` is fixed today                                              |
| 8     | Usage and billing   | `mock.ts`, `fixtures/scenarios.ts`        | Metering and payments                           | Prices and limits are undecided                                        |
| 9     | Connection          | `mock.ts`                                 | Browser online state                            | It ignores the real connection today                                   |
| 10    | Demo bar            | `demo-bar.tsx`, `use-demo-scenarios.ts`   | Remove                                          | Also remove `services.demo`                                            |

## Not behind a service yet

These are saved by `src/lib/demo-store.ts`, which screens call directly. They hold the learner's own state, not fixture data, but need a contract before they can follow someone across devices:

- the unfinished question on the start page
- lesson progress: help level, transcript and step checks
- review attempts, including whether help was used
- the selected demo state
