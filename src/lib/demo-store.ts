import { useSyncExternalStore } from "react";
import { z } from "zod";

import { SCENARIO_IDS, type ScenarioId } from "@/lib/demo-scenarios";
import {
  emptyLesson,
  emptyReview,
  lessonRecordSchema,
  reviewRecordSchema,
  type LessonRecord,
  type ReviewRecord,
} from "@/lib/lesson/schema";
import type { QuestionInput } from "@/services/types";

const STORAGE_KEY = "lumenboard.demo.v1";

const modeSchema = z.enum(["learn", "homework", "exam"]);
const sourceSchema = z.object({ id: z.string(), name: z.string(), sizeBytes: z.number() });
const stateSchema = z.object({
  scenarioId: z.enum(SCENARIO_IDS),
  composer: z.object({
    question: z.string(),
    mode: modeSchema,
    sources: z.array(sourceSchema),
  }),
  boards: z.array(
    z.object({
      id: z.string(),
      kind: z.enum(["question", "blank"]),
      question: z.string(),
      mode: modeSchema,
      sources: z.array(sourceSchema),
      createdAt: z.string(),
    }),
  ),
  /** Lesson progress by board, and practice attempts by review. */
  lessons: z.record(z.string(), lessonRecordSchema).default({}),
  reviews: z.record(z.string(), reviewRecordSchema).default({}),
});

export type DemoState = z.infer<typeof stateSchema>;

export const initialDemoState: DemoState = {
  scenarioId: "guest",
  composer: { question: "", mode: "learn", sources: [] },
  boards: [],
  lessons: {},
  reviews: {},
};

let state = initialDemoState;
let loaded = false;
const listeners = new Set<() => void>();

function readStorage(): DemoState {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return initialDemoState;
    const parsed = stateSchema.safeParse(JSON.parse(raw));
    return parsed.success ? parsed.data : initialDemoState;
  } catch {
    return initialDemoState;
  }
}

export function getDemoState(): DemoState {
  if (!loaded && typeof window !== "undefined") {
    loaded = true;
    state = readStorage();
  }
  return state;
}

export function setDemoState(next: DemoState) {
  state = next;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
  } catch {
    // Storage can be blocked or full; the draft then lasts until the page is closed.
  }
  listeners.forEach((listener) => listener());
}

export function updateComposer(patch: Partial<QuestionInput>) {
  const current = getDemoState();
  setDemoState({ ...current, composer: { ...current.composer, ...patch } });
}

export function updateLesson(boardId: string, change: (lesson: LessonRecord) => LessonRecord) {
  const current = getDemoState();
  const lesson = change(current.lessons[boardId] ?? emptyLesson);
  setDemoState({ ...current, lessons: { ...current.lessons, [boardId]: lesson } });
}

export function updateReview(id: string, patch: Partial<ReviewRecord>) {
  const current = getDemoState();
  const review = { ...(current.reviews[id] ?? emptyReview), ...patch };
  setDemoState({ ...current, reviews: { ...current.reviews, [id]: review } });
}

export function setScenario(scenarioId: ScenarioId) {
  setDemoState({ ...getDemoState(), scenarioId });
}

/** Clears everything and returns the previous state so the reset can be undone. */
export function resetDemo(): DemoState {
  const previous = getDemoState();
  setDemoState(initialDemoState);
  return previous;
}

function subscribe(listener: () => void) {
  const onStorage = (event: StorageEvent) => {
    if (event.key !== STORAGE_KEY && event.key !== null) return;
    state = readStorage();
    listener();
  };
  listeners.add(listener);
  window.addEventListener("storage", onStorage);
  return () => {
    listeners.delete(listener);
    window.removeEventListener("storage", onStorage);
  };
}

export function useDemoState(): DemoState {
  return useSyncExternalStore(subscribe, getDemoState, () => initialDemoState);
}
