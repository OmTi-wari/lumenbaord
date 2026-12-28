import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowRight } from "lucide-react";
import { useState } from "react";
import { z } from "zod";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useServiceQuery } from "@/hooks/use-service-query";
import { modeLabel } from "@/lib/modes";
import { services, type Board } from "@/services";

const title = "Your boards | LumenBoard";
const description = "Find and reopen your boards.";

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
    ],
  }),
  component: BoardsPage,
});

const titleOf = (board: Board) =>
  board.kind === "blank" ? board.question || "Blank board" : board.question;

function BoardsPage() {
  const { q = "" } = Route.useSearch();
  const navigate = Route.useNavigate();
  const { data: boards, refetch } = useServiceQuery(["boards"], services.boards.list);
  const { data: courses, refetch: refetchCourses } = useServiceQuery(
    ["courses"],
    services.courses.list,
  );
  const [binder, setBinder] = useState("");
  const [message, setMessage] = useState("");
  const wanted = q.trim().toLowerCase();
  const found = boards?.filter((board) => titleOf(board).toLowerCase().includes(wanted));
  const canManage = Boolean(services.boards.remove);

  const refresh = async () => {
    await Promise.all([refetch(), refetchCourses()]);
  };

  return (
    <main className="mx-auto w-full max-w-3xl flex-1 px-4 py-8 sm:px-6 lg:py-14">
      <h1 className="text-3xl font-semibold tracking-tight sm:text-4xl">Your boards</h1>
      <p className="mt-3 text-muted-foreground">
        {canManage
          ? "Boards kept with this guest session or account."
          : "Kept in this browser only."}
      </p>
      {canManage && services.courses.create && (
        <form
          className="mt-6 flex flex-col gap-2 sm:flex-row"
          onSubmit={(event) => {
            event.preventDefault();
            void services.courses
              .create?.(binder)
              .then(async () => {
                setBinder("");
                setMessage("");
                await refresh();
              })
              .catch((error: unknown) => {
                setMessage(
                  error instanceof Error ? error.message : "The binder could not be created.",
                );
              });
          }}
        >
          <Input
            aria-label="New binder name"
            placeholder="New binder name"
            value={binder}
            onChange={(event) => setBinder(event.target.value)}
            className="h-11 bg-card text-base md:text-base"
          />
          <Button type="submit" className="h-11" disabled={!binder.trim()}>
            Create binder
          </Button>
        </form>
      )}
      {courses && courses.length > 0 && (
        <ul className="mt-4 grid gap-2">
          {courses.map((course) => (
            <li key={course.id} className="flex items-center gap-2">
              <span className="min-w-0 flex-1 truncate font-semibold">{course.title}</span>
              {services.courses.rename && (
                <Button
                  variant="ghost"
                  className="h-11"
                  onClick={() => {
                    const next = window.prompt("Rename binder", course.title);
                    if (!next) return;
                    void services.courses.rename?.(course.id, next).then(refresh);
                  }}
                >
                  Rename
                </Button>
              )}
            </li>
          ))}
        </ul>
      )}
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
            <li key={board.id} className="flex items-center gap-2">
              <Link
                to="/board/$id"
                params={{ id: board.id }}
                className="flex min-h-16 min-w-0 flex-1 items-center gap-3 rounded-sm py-3 hover:bg-accent focus-visible:outline-2 focus-visible:outline-ring"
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
              {canManage && (
                <div className="flex shrink-0 gap-1">
                  {services.boards.rename && (
                    <Button
                      variant="ghost"
                      className="h-11"
                      onClick={() => {
                        const next = window.prompt("Rename board", titleOf(board));
                        if (next == null) return;
                        void services.boards.rename?.(board.id, next).then(refresh);
                      }}
                    >
                      Rename
                    </Button>
                  )}
                  {services.boards.assignCourse && courses && courses.length > 0 && (
                    <Button
                      variant="ghost"
                      className="h-11"
                      onClick={() => {
                        const next = window.prompt(
                          "Binder name",
                          courses.find((course) => course.boardIds.includes(board.id))?.title ?? "",
                        );
                        const course = courses.find((item) => item.title === next);
                        void services.boards
                          .assignCourse?.(board.id, course?.id ?? null)
                          .then(refresh);
                      }}
                    >
                      Binder
                    </Button>
                  )}
                  {services.boards.remove && (
                    <Button
                      variant="ghost"
                      className="h-11"
                      onClick={() => {
                        if (!window.confirm("Delete this board? It will stay deleted.")) return;
                        void services.boards.remove?.(board.id).then(refresh);
                      }}
                    >
                      Delete
                    </Button>
                  )}
                </div>
              )}
            </li>
          ))}
        </ul>
      )}
      {message && (
        <p role="alert" className="mt-4 text-sm text-destructive">
          {message}
        </p>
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
