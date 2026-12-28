import { useCallback, useEffect, useRef, useState } from "react";

import type { BoardDoc } from "@/lib/board/schema";
import { ServiceError, services } from "@/services";

export type SaveStatus = "saving" | "saved" | "failed" | "conflict";

/** Saves every new revision to this device, one write at a time. */
export function useBoardSave(doc: BoardDoc, initialRevision: number | null) {
  const latest = useRef(doc);
  const storedRevision = useRef(initialRevision);
  const running = useRef(false);
  const [status, setStatus] = useState<SaveStatus>("saving");

  const save = useCallback(async () => {
    if (running.current) return;
    running.current = true;
    try {
      while (latest.current.revision !== storedRevision.current) {
        setStatus("saving");
        const next = latest.current;
        await services.documents.save(next, storedRevision.current);
        storedRevision.current = next.revision;
      }
      setStatus("saved");
    } catch (error) {
      setStatus(error instanceof ServiceError && error.code === "conflict" ? "conflict" : "failed");
    } finally {
      running.current = false;
    }
  }, []);

  useEffect(() => {
    latest.current = doc;
    void save();
  }, [doc, save]);

  useEffect(() => {
    if (status === "saved") return;
    const warn = (event: BeforeUnloadEvent) => {
      if (latest.current.revision !== storedRevision.current) event.preventDefault();
    };
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [status]);

  return { status, retry: save };
}
