import {
  BOARD_SCHEMA_VERSION,
  type BoardDoc,
  type BoardObject,
  type NewObject,
  type Stroke,
  type StrokePoint,
} from "./schema";

interface ObjectPatch {
  id: string;
  before: BoardObject | null;
  after: BoardObject | null;
}

export interface EditorState {
  doc: BoardDoc;
  /** Only the learner's own steps, oldest first. */
  undo: ObjectPatch[][];
  redo: ObjectPatch[][];
}

export function createBoardDoc(id: string, objects: BoardObject[]): BoardDoc {
  return { schemaVersion: BOARD_SCHEMA_VERSION, id, revision: 1, updatedAt: Date.now(), objects };
}

export const createEditor = (doc: BoardDoc): EditorState => ({ doc, undo: [], redo: [] });

export function createLearnerObject(
  doc: BoardDoc,
  added: NewObject,
  position: { x: number; y: number },
): BoardObject {
  return {
    ...added,
    ...position,
    id: crypto.randomUUID(),
    author: "learner",
    revision: doc.revision,
    z: doc.objects.reduce((top, object) => Math.max(top, object.z), 0) + 1,
    createdAt: Date.now(),
  };
}

const round = (value: number) => Math.round(value * 100) / 100;

/** Turns points in board coordinates into a stroke anchored at its own corner. */
export function createStroke(
  doc: BoardDoc,
  points: StrokePoint[],
  simulatePressure: boolean,
): Stroke {
  const x = Math.min(...points.map((point) => point[0]));
  const y = Math.min(...points.map((point) => point[1]));
  const content: Stroke["content"] = {
    points: points.map(([px, py, pressure]) => [round(px - x), round(py - y), round(pressure)]),
    size: 4,
    simulatePressure,
  };
  return {
    ...createLearnerObject(doc, { kind: "stroke", content }, { x: round(x), y: round(y) }),
    kind: "stroke",
    content,
  };
}

function applyPatches(doc: BoardDoc, patches: ObjectPatch[]): BoardDoc {
  const revision = doc.revision + 1;
  const objects = new Map(doc.objects.map((object) => [object.id, object]));
  for (const { id, after } of patches) {
    if (after) objects.set(id, { ...after, revision });
    else objects.delete(id);
  }
  return {
    ...doc,
    revision,
    updatedAt: Date.now(),
    objects: [...objects.values()].sort((a, b) => a.createdAt - b.createdAt),
  };
}

function commit(state: EditorState, patch: ObjectPatch): EditorState {
  const isTutorMark = patch.before?.author === "tutor" || patch.after?.author === "tutor";
  if (isTutorMark) return state;
  return { doc: applyPatches(state.doc, [patch]), undo: [...state.undo, [patch]], redo: [] };
}

export const addObject = (state: EditorState, object: BoardObject) =>
  commit(state, { id: object.id, before: null, after: object });

export function removeObject(state: EditorState, id: string): EditorState {
  const before = state.doc.objects.find((object) => object.id === id);
  return before ? commit(state, { id, before, after: null }) : state;
}

export function updateObject(
  state: EditorState,
  id: string,
  change: (object: BoardObject) => BoardObject,
): EditorState {
  const before = state.doc.objects.find((object) => object.id === id);
  return before ? commit(state, { id, before, after: change(before) }) : state;
}

export function restack(state: EditorState, id: string, to: "front" | "back"): EditorState {
  const orders = state.doc.objects.map((object) => object.z);
  const z = to === "front" ? Math.max(...orders) + 1 : Math.min(...orders) - 1;
  return updateObject(state, id, (object) => ({ ...object, z }));
}

export function undo(state: EditorState): EditorState {
  const step = state.undo.at(-1);
  if (!step) return state;
  const inverse = step.map(({ id, before, after }) => ({ id, before: after, after: before }));
  return {
    doc: applyPatches(state.doc, inverse),
    undo: state.undo.slice(0, -1),
    redo: [...state.redo, step],
  };
}

export function redo(state: EditorState): EditorState {
  const step = state.redo.at(-1);
  if (!step) return state;
  return {
    doc: applyPatches(state.doc, step),
    undo: [...state.undo, step],
    redo: state.redo.slice(0, -1),
  };
}

/** The board as shown: anchored marks sit with their line, or are left out once it changed. */
export function visibleDoc(doc: BoardDoc): BoardDoc {
  if (!doc.objects.some((object) => object.anchor)) return doc;
  const objects = doc.objects.flatMap((object) => {
    const { anchor } = object;
    if (!anchor) return [object];
    const line = doc.objects.find((item) => item.id === anchor.id);
    if (line?.kind !== "math" || line.content.latex !== anchor.latex) return [];
    return [{ ...object, x: line.x + anchor.dx, y: line.y + anchor.dy }];
  });
  return { ...doc, objects };
}

/** Tutor marks never enter the learner's undo history. */
export function addTutorMark(state: EditorState, object: BoardObject): EditorState {
  const mark: BoardObject = { ...object, author: "tutor" };
  return {
    ...state,
    doc: applyPatches(state.doc, [{ id: mark.id, before: null, after: mark }]),
  };
}
