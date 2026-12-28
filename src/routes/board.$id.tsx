import { createFileRoute } from "@tanstack/react-router";
import { lazy, Suspense } from "react";

import { BoardMessage } from "@/components/board/board-message";
import { useServiceQuery } from "@/hooks/use-service-query";
import { services } from "@/services";

// Loaded only once a board is found in this browser, so it never runs on the server.
const BoardWorkspace = lazy(() => import("@/components/board/board-workspace"));

const title = "Your board | LumenBoard";
const description = "An editable whiteboard kept in this browser.";

export const Route = createFileRoute("/board/$id")({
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
  component: BoardPage,
});

function BoardPage() {
  const { id } = Route.useParams();
  const { data: board, isPending } = useServiceQuery(["board", id], () => services.boards.get(id));
  const opening = <BoardMessage title="Opening your board…" />;

  if (isPending) return opening;
  if (!board) {
    return (
      <BoardMessage
        title="This board isn’t here"
        detail="Demo boards live only in the browser that created them, until the demo is reset."
      />
    );
  }
  return (
    <Suspense fallback={opening}>
      <BoardWorkspace key={board.id} board={board} />
    </Suspense>
  );
}
