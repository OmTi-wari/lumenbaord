<!-- LOVABLE:BEGIN -->
> [!IMPORTANT]
> This project is connected to [Lovable](https://lovable.dev). Avoid rewriting
> published git history — force pushing, or rebasing/amending/squashing commits
> that are already pushed — as it rewrites history on Lovable's side and the
> user will likely lose their project history.
>
> Commits you push to the connected branch sync back to Lovable and show up in
> the editor, so keep the branch in a working state.

## What Lovable manages

Rules outside this block are the project's own. Change the pieces below in
Lovable, not by hand. With the [Lovable MCP](https://mcp.lovable.dev)
connected, `send_message` asks Lovable to do it; otherwise ask the user to
use the editor.

- **Database.** Do not add or edit `supabase/migrations/` or `drizzle/`.
  Ask Lovable to change the schema.
- **Generated files.** Do not edit a file whose header says it is automatically
  generated.
- **AI gateway.** Keep model calls on Lovable's gateway, and keep
  `LOVABLE_API_KEY` out of browser code.
- **Connectors.** Lovable provides native connectors. `list_connectors` shows
  which are enabled; `get_connector_setup_url` only returns the dashboard link. When a
  connector is enabled, calls go through the connector gateway and need
  `LOVABLE_API_KEY`. When Lovable does not provide one, users can bring their
  own key and store it in Secrets.
- **Secrets.** Lovable manages them. Do not put secret values in the repo.
<!-- LOVABLE:END -->

## Architecture
- UI reads data only through `src/services` (contracts in `types.ts`), so mocks can be replaced without touching components.
- Demo data lives only in `src/fixtures`; components never import it, so one switch changes every screen.
- Demo state (composer draft, board list, selected fixture) lives in `src/lib/demo-store.ts`, because there is no backend.
- Board contents are a versioned `BoardDoc` (`src/lib/board/schema.ts`) in IndexedDB through `services.documents`; the viewport is stored apart so looking around never changes the document.
- Board edits go through the pure functions in `src/lib/board/editor.ts`, which keep tutor marks out of the learner's undo history.
- The scripted tutor lives in `src/services/scripted-tutor.ts` with its content in `src/fixtures/lesson.ts`; it returns turns as data, and `src/lib/lesson/turn-player.ts` plays them, so stopping a turn cancels everything still queued.
- A step check stores the exact line it checked, and tutor marks are anchored to that line, so an edit invalidates both without extra bookkeeping.
