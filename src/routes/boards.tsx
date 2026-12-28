import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowRight } from "lucide-react";
import { z } from "zod";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useServiceQuery } from "@/hooks/use-service-query";
import { modeLabel } from "@/lib/modes";
import { services, type Board } from "@/services";

const title = "Your boards | LumenBoard";
const description = "Find and reopen the boards kept in this browser.";

export const Route = createFileRoute("/boards")({
  validateSearch: z.object({ q: z.string().optional() }),
  head: () => ({
    meta: [
      { title },
      { name: "description", content: description },
      { name: "robots", content: "noindex" },
      { property: "og:title", content: title },
      { property: "og:description", content: description },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: BoardsPage,
});

const titleOf = (board: Board) => (board.kind === "blank" ? "Blank board" : board.question);

function BoardsPage() {
  const { q = "" } = Route.useSearch();
  const navigate = Route.useNavigate();
  const { data: boards } = useServiceQuery(["boards"], services.boards.list);
  const wanted = q.trim().toLowerCase();
  const found = boards?.filter((board) => titleOf(board).toLowerCase().includes(wanted));

  return (
    <main className="mx-auto w-full max-w-3xl flex-1 px-4 py-8 sm:px-6 lg:py-14">
      <h1 className="text-3xl font-semibold tracking-tight sm:text-4xl">Your boards</h1>
      <p className="mt-3 text-muted-foreground">Kept in this browser only.</p>
      {boards && boards.length > 0 && (
        <Input
          type="search"
          aria-label="Find a board"
          placeholder="Find a board by its question"
          value={q}
          onChange={(event) =>
            void navigate({
              to: ".",
              search: event.target.value ? { q: event.target.value } : {},
              replace: true,
            })
          }
          className="mt-6 h-11 bg-card text-base md:text-base"
        />
      )}
      {found && found.length > 0 && (
        <ul className="mt-4 divide-y border-y">
          {found.map((board) => (
            <li key={board.id}>
              <Link
                to="/board/$id"
                params={{ id: board.id }}
                className="flex min-h-16 items-center gap-3 rounded-sm py-3 hover:bg-accent focus-visible:outline-2 focus-visible:outline-ring"
              >
                <span className="min-w-0 flex-1">
                  <span className="line-clamp-2 font-semibold wrap-anywhere">{titleOf(board)}</span>
                  <span className="mt-1 block text-sm text-muted-foreground">
                    {board.kind === "question" && `${modeLabel(board.mode)}, `}
                    {new Date(board.createdAt).toLocaleString(undefined, {
                      dateStyle: "medium",
                      timeStyle: "short",
                    })}
                  </span>
                </span>
                <ArrowRight className="size-4 shrink-0" aria-hidden="true" />
              </Link>
            </li>
          ))}
        </ul>
      )}
      <p role="status" className="mt-6">
        {!boards && "Loading your boards…"}
        {boards?.length === 0 && "No boards yet. They appear here as soon as you start one."}
        {boards && boards.length > 0 && found?.length === 0 && `No board matches “${q}”.`}
      </p>
      <Button asChild size="lg" className="mt-6">
        <Link to="/">Start a new board</Link>
      </Button>
    </main>
  );
}
