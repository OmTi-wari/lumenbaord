import { useEffect, useState } from "react";

import { BoardEditor } from "@/components/board/board-editor";
import { BoardMessage } from "@/components/board/board-message";
import { Button } from "@/components/ui/button";
import { services, type Board, type StoredBoard } from "@/services";

type Loaded = { attempt: number; stored: StoredBoard | null };

/** Opens the saved copy of a board from this device. */
export default function BoardWorkspace({ board }: { board: Board }) {
  const [attempt, setAttempt] = useState(0);
  const [loaded, setLoaded] = useState<Loaded | null>(null);

  useEffect(() => {
    let active = true;
    services.documents.load(board).then(
      (stored) => active && setLoaded({ attempt, stored }),
      () => active && setLoaded({ attempt, stored: null }),
    );
    return () => {
      active = false;
    };
  }, [attempt, board]);

  const retry = () => setAttempt((count) => count + 1);

  if (loaded?.attempt !== attempt) return <BoardMessage title="Opening your board…" />;
  if (!loaded.stored) {
    return (
      <BoardMessage
        title="This board couldn’t be opened"
        detail="This browser is blocking storage, or the saved copy can’t be read. Nothing was changed. Allow site data for this page, then try again."
      >
        <Button size="lg" onClick={retry}>
          Try again
        </Button>
      </BoardMessage>
    );
  }
  return <BoardEditor key={attempt} board={board} stored={loaded.stored} onReload={retry} />;
}
