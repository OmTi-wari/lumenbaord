# LumenBoard

A whiteboard and scripted tutor for adults learning on their own. B5 adds guest sessions, email-code sign-in against a local test double, and private board lists. Drawing still stays in this browser. The tutor, checks, review and billing stay simulated in development.

## Run it

```sh
npm install
npm run dev      # http://localhost:8080
npm test         # rules, samples and B5 account checks
npm run lint
npm run build
npx tsc --noEmit # types
```

See `.env.example` and [B5 notes](docs/b5-accounts.md). Development uses a local SQLite file and a local sign-in mailbox. No real email is sent.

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
