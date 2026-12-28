# BoardDoc version 1

Defined and checked in `src/lib/board/schema.ts`. See `samples/board-doc-v1.json` for one object of every kind and `samples/board-doc-v1.schema.json` for the JSON Schema. A test keeps the sample readable.

| Field           | Meaning                                       |
| --------------- | --------------------------------------------- |
| `schemaVersion` | Always `1`                                    |
| `id`            | The board ID                                  |
| `revision`      | Rises by one with every change, undo included |
| `updatedAt`     | Milliseconds since 1970                       |
| `objects`       | In the order they were made                   |

Every object has `id`, `author` (`learner` or `tutor`), `x` and `y` (top-left corner in board units), `revision` (the document revision of its last change), `z` (higher is in front), `createdAt`, `kind` and `content`.

| Kind         | Content                                                                                                          |
| ------------ | ---------------------------------------------------------------------------------------------------------------- |
| `stroke`     | `points` as `[x, y, pressure]` from the object's corner, `size`, `simulatePressure`, optional `tone` and `label` |
| `math`       | `latex`                                                                                                          |
| `graph`      | `slope`, `intercept`, `xMin`, `xMax`, `xLabel`, `yLabel`. Points and the y range are computed                    |
| `annotation` | `text`, `width`                                                                                                  |
| `clip`       | `origin` (`transcript` or `source`), `label`, `quote`                                                            |

An optional `anchor` (`id`, `latex`, `dx`, `dy`) ties a tutor mark to one equation. The mark follows that line and hides when its text changes or it is removed.

## Storage

- IndexedDB database `lumenboard`, version 1, with stores `docs` and `viewports`, both keyed by board ID.
- The view (`cx`, `cy`, `zoom`) is stored apart and never changes the document.
- Undo history is kept in memory only and holds the learner's own steps.
- A document that can't be read is never overwritten. A later format needs a new `schemaVersion` and a migration in `local-documents.ts`.
