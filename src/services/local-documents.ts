import { seededObjects } from "@/fixtures/board-docs";
import { LESSON_START } from "@/fixtures/lesson";
import { createBoardDoc } from "@/lib/board/editor";
import {
  boardDocSchema,
  viewportSchema,
  type BoardDoc,
  type BoardObject,
} from "@/lib/board/schema";

import { lessonFor } from "./scripted-tutor";
import { ServiceError, type Board, type DocumentService } from "./types";

const DOCS = "docs";
const VIEWPORTS = "viewports";

let ownerKey = "local";
let connection: Promise<IDBDatabase> | null = null;

export function setDocumentOwner(next: string) {
  if (ownerKey === next) return;
  ownerKey = next;
  connection = null;
}

export function documentOwner() {
  return ownerKey;
}

function databaseName() {
  return ownerKey === "local" ? "lumenboard" : `lumenboard:${ownerKey}`;
}

function openDatabase(): Promise<IDBDatabase> {
  connection ??= new Promise<IDBDatabase>((resolve, reject) => {
    const request = indexedDB.open(databaseName(), 1);
    request.onupgradeneeded = () => {
      request.result.createObjectStore(DOCS, { keyPath: "id" });
      request.result.createObjectStore(VIEWPORTS, { keyPath: "id" });
    };
    request.onsuccess = () => {
      const database = request.result;
      const forget = () => {
        connection = null;
      };
      database.onclose = forget;
      database.onversionchange = () => {
        database.close();
        forget();
      };
      resolve(database);
    };
    request.onerror = () => reject(request.error);
  }).catch((error: unknown) => {
    connection = null;
    throw error;
  });
  return connection;
}

/** Runs one transaction and resolves only once its changes are stored. */
async function transact<T>(
  mode: IDBTransactionMode,
  run: (transaction: IDBTransaction, setResult: (value: T) => void) => void,
): Promise<T | undefined> {
  try {
    const database = await openDatabase();
    return await new Promise<T | undefined>((resolve, reject) => {
      const transaction = database.transaction([DOCS, VIEWPORTS], mode);
      let result: T | undefined;
      transaction.oncomplete = () => resolve(result);
      transaction.onabort = () => reject(transaction.error);
      run(transaction, (value) => {
        result = value;
      });
    });
  } catch (error) {
    throw new ServiceError(
      "storage",
      error instanceof Error ? error.message : "This device could not store the board.",
    );
  }
}

function initialDoc(board: Board): BoardDoc {
  const seeded = seededObjects[board.id];
  if (seeded) return createBoardDoc(board.id, seeded);
  const question: BoardObject = {
    id: `${board.id}-question`,
    author: "learner",
    kind: "annotation",
    x: 0,
    y: 0,
    revision: 1,
    z: 1,
    createdAt: Date.parse(board.createdAt),
    content: { text: board.question || "Question", width: 460 },
  };
  if (lessonFor(board.question)) {
    const start: BoardObject = {
      id: `${board.id}-start`,
      author: "tutor",
      kind: "math",
      x: 0,
      y: 152,
      revision: 1,
      z: 2,
      createdAt: question.createdAt + 1,
      content: { latex: LESSON_START },
    };
    return createBoardDoc(board.id, [question, start]);
  }
  return createBoardDoc(board.id, board.kind === "blank" ? [] : [question]);
}

export const localDocuments: DocumentService = {
  load: async (board) => {
    const stored: { doc?: unknown; viewport?: unknown } = {};
    await transact("readonly", (transaction) => {
      const doc = transaction.objectStore(DOCS).get(board.id);
      const viewport = transaction.objectStore(VIEWPORTS).get(board.id);
      doc.onsuccess = () => {
        stored.doc = doc.result;
      };
      viewport.onsuccess = () => {
        stored.viewport = viewport.result;
      };
    });
    const viewport = viewportSchema.safeParse(stored.viewport);
    if (stored.doc === undefined) {
      return { doc: initialDoc(board), storedRevision: null, viewport: null };
    }
    const doc = boardDocSchema.safeParse(stored.doc);
    // Never start over from an unreadable copy: the next save would overwrite it.
    if (!doc.success) throw new ServiceError("storage", "The saved board could not be read.");
    return {
      doc: doc.data,
      storedRevision: doc.data.revision,
      viewport: viewport.success ? viewport.data : null,
    };
  },
  save: async (doc, storedRevision) => {
    const outcome = await transact<"saved" | "conflict">("readwrite", (transaction, setResult) => {
      const store = transaction.objectStore(DOCS);
      const current = store.get(doc.id);
      current.onsuccess = () => {
        const saved = current.result as BoardDoc | undefined;
        if (saved && saved.revision !== storedRevision) {
          setResult("conflict");
          return;
        }
        store.put(doc);
        setResult("saved");
      };
    });
    if (outcome === "conflict") {
      throw new ServiceError("conflict", "The board changed in another tab.");
    }
  },
  saveViewport: async (boardId, viewport) => {
    await transact("readwrite", (transaction) => {
      transaction.objectStore(VIEWPORTS).put({ id: boardId, ...viewport });
    });
  },
  takeAll: async () => {
    const taken: { docs: unknown[]; viewports: unknown[] } = { docs: [], viewports: [] };
    await transact("readwrite", (transaction) => {
      for (const [name, key] of [
        [DOCS, "docs"],
        [VIEWPORTS, "viewports"],
      ] as const) {
        const store = transaction.objectStore(name);
        const all = store.getAll();
        all.onsuccess = () => {
          taken[key] = all.result;
          store.clear();
        };
      }
    });
    return taken;
  },
  restoreAll: async (snapshot) => {
    await transact("readwrite", (transaction) => {
      snapshot.docs.forEach((doc) => transaction.objectStore(DOCS).put(doc));
      snapshot.viewports.forEach((view) => transaction.objectStore(VIEWPORTS).put(view));
    });
  },
};

/** Copies a guest's local boards into the signed-in account and keeps the guest copy until that succeeds. */
export async function copyDocumentsForOwner(fromKey: string, toKey: string) {
  if (fromKey === toKey) return;
  const previous = ownerKey;
  setDocumentOwner(fromKey);
  const snapshot = await localDocuments.takeAll();
  try {
    setDocumentOwner(toKey);
    await localDocuments.restoreAll(snapshot);
    setDocumentOwner(fromKey);
    await localDocuments.restoreAll(snapshot);
    setDocumentOwner(toKey);
  } catch (error) {
    setDocumentOwner(fromKey);
    await localDocuments.restoreAll(snapshot).catch(() => undefined);
    setDocumentOwner(previous);
    throw error;
  }
}
