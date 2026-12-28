# LumenBoard

A whiteboard and scripted tutor for adults learning on their own. This is a working frontend with **no backend**: boards stay in the browser, and the tutor, checks, sign-in and pricing are mocks.

## Run it

```sh
bun install
bun run dev      # http://localhost:8080
bun run test     # rules and samples
bun run lint
bun run build
npx tsc --noEmit # types
```

No environment variables are needed; see `.env.example`.

## Try it in two minutes

1. On the start page choose **Use this question**, then **Start lesson**.
2. Pick the sample `2x + 3 = 14` and press **Check**. The tutor underlines +3 and asks a question.
3. Press **Stop**, or answer with `2x + 6 = 14` or `x + 3 = 7`.
4. Open **See the recap**, then **Try another**.

The **Demo** bar switches between nine demo states, such as offline or save failure. **Reset demo** clears everything and offers Undo.

## How it fits together

- `src/routes`: pages
- `src/components`: screens and parts; they call `services` and never import fixtures (a lint rule enforces this)
- `src/services`: the contracts (`types.ts`) and today's mocks (`mock.ts`)
- `src/fixtures`: all demo data
- `src/lib/board`: the board document, editing rules, geometry and export
- `src/lib/lesson`: step checks and playing tutor turns

## Handoff documents

| Document                                                  | Contents                                                                |
| --------------------------------------------------------- | ----------------------------------------------------------------------- |
| [Route map](docs/handoff/routes.md)                       | Every address, what it needs and its states                             |
| [Visual tokens](docs/handoff/visual-tokens.md)            | Colors, type, shape and spacing                                         |
| [Component inventory](docs/handoff/components.md)         | What each part does                                                     |
| [Service contracts](docs/handoff/service-contracts.md)    | Typed interfaces and errors                                             |
| [Mock replacement list](docs/handoff/mock-replacement.md) | What to replace, and in what order                                      |
| [BoardDoc version 1](docs/handoff/board-doc-v1.md)        | The saved board format                                                  |
| [Samples](docs/handoff/samples)                           | Board, events, errors, demo states and a JSON Schema                    |
| [Audit](docs/handoff/audit.md)                            | Checks, fixes, untested devices, remaining issues and every placeholder |
| [Screen references](docs/handoff/screens.md)              | Pictures and the steps that produce them                                |
