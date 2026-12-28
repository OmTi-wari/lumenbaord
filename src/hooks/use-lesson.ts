import { useEffect, useRef, useState } from "react";

import type { BoardDoc } from "@/lib/board/schema";
import { getDemoState, updateLesson, useDemoState } from "@/lib/demo-store";
import { findUnclear } from "@/lib/lesson/math";
import { currentCheck, settleChecks, verifiedLines } from "@/lib/lesson/progress";
import {
  emptyLesson,
  unverified,
  type CheckResult,
  type HelpLevel,
  type StepStatus,
  type TutorMark,
} from "@/lib/lesson/schema";
import { playTurn } from "@/lib/lesson/turn-player";
import { problemOf, type ServiceProblem } from "@/lib/service-problem";
import { services, type LessonScript, type TutorRequest } from "@/services";

export interface LessonStep {
  objectId: string;
  latex: string;
  status: StepStatus;
  result: CheckResult | null;
}

interface LessonBoard {
  getDoc: () => BoardDoc;
  /** Adds a line of the learner's working and returns its ID. */
  addLine: (latex: string) => string;
  drawMark: (mark: TutorMark, lineId: string | null) => void;
}

/** Runs the lesson on one board: checks steps, plays tutor turns and keeps the transcript. */
export function useLesson(
  boardId: string,
  lesson: LessonScript | null,
  doc: BoardDoc,
  board: LessonBoard,
) {
  const record = useDemoState().lessons[boardId] ?? emptyLesson;
  const [draft, setDraft] = useState("");
  const [pending, setPending] = useState<{ objectId: string; latex: string } | null>(null);
  const [turn, setTurn] = useState<{ caption: string } | null>(null);
  const [turnProblem, setTurnProblem] = useState<(ServiceProblem & { retry: () => void }) | null>(
    null,
  );

  const latestBoard = useRef(board);
  latestBoard.current = board;
  const checkNumber = useRef(0);
  const turnNumber = useRef(0);
  const stopPlaying = useRef<(() => void) | null>(null);

  const checks = settleChecks(record.checks, doc);
  const readRecord = () => getDemoState().lessons[boardId] ?? emptyLesson;

  const write = (speaker: "learner" | "tutor", text: string, ms: number) =>
    updateLesson(boardId, (before) => ({
      ...before,
      clockMs: before.clockMs + ms,
      transcript: [
        ...before.transcript,
        { id: crypto.randomUUID(), speaker, text, atMs: before.clockMs, stopped: false },
      ],
    }));

  /** Ends the turn for good: a reply still on its way and marks still queued are both dropped. */
  const stop = () => {
    turnNumber.current += 1;
    if (stopPlaying.current) {
      stopPlaying.current();
      stopPlaying.current = null;
      updateLesson(boardId, (before) => ({
        ...before,
        transcript: before.transcript.map((entry, index, all) =>
          index === all.length - 1 && entry.speaker === "tutor"
            ? { ...entry, stopped: true }
            : entry,
        ),
      }));
    }
    setTurn(null);
  };

  const startTurn = async (reason: TutorRequest["reason"], lineObjectId: string | null) => {
    if (!lesson) return;
    stop();
    const number = turnNumber.current;
    setTurnProblem(null);
    setTurn({ caption: "" });
    try {
      const before = readRecord();
      const script = await services.tutoring.respond({
        lessonId: lesson.id,
        help: before.help,
        lineId:
          currentCheck(settleChecks(before.checks, latestBoard.current.getDoc()))?.result.lineId ??
          null,
        reason,
      });
      if (number !== turnNumber.current) return;
      stopPlaying.current = playTurn(script, {
        onSay: (text, ms) => {
          write("tutor", text, ms);
          setTurn({ caption: text });
        },
        onMark: (mark) => latestBoard.current.drawMark(mark, lineObjectId),
        onEnd: () => {
          stopPlaying.current = null;
          setTurn(null);
        },
      });
    } catch (error) {
      if (number !== turnNumber.current) return;
      setTurn(null);
      setTurnProblem({
        ...problemOf(error),
        retry: () => void startTurn(reason, lineObjectId),
      });
    }
  };

  const saveCheck = (objectId: string, latex: string, result: CheckResult) =>
    updateLesson(boardId, (before) => ({
      ...before,
      checks: [
        ...before.checks.filter((check) => check.objectId !== objectId),
        { objectId, latex, result },
      ],
    }));

  const lineOf = (objectId: string) => {
    const object = latestBoard.current.getDoc().objects.find((item) => item.id === objectId);
    return object?.kind === "math" ? object.content.latex : null;
  };

  const check = async (objectId: string) => {
    const latex = lineOf(objectId);
    if (!lesson || latex === null) return;
    stop();
    setTurnProblem(null);
    checkNumber.current += 1;
    const number = checkNumber.current;

    const unclear = findUnclear(latex);
    if (unclear) {
      setPending(null);
      saveCheck(
        objectId,
        latex,
        unverified(
          `The ${unclear.symbol} could be a ${unclear.digit}. Edit the line first, then check it.`,
        ),
      );
      return;
    }

    setPending({ objectId, latex });
    saveCheck(objectId, latex, unverified("Not checked yet."));
    let result: CheckResult;
    try {
      const others = readRecord().checks.filter((item) => item.objectId !== objectId);
      result = await services.checks.checkStep({
        lessonId: lesson.id,
        latex,
        verified: verifiedLines(settleChecks(others, latestBoard.current.getDoc())),
      });
    } catch (error) {
      result = unverified(`${problemOf(error).reason}, so this line wasn’t checked.`);
    }
    if (number !== checkNumber.current) return;
    setPending(null);
    // The line was edited or removed while it was being checked, so the answer no longer applies.
    if (lineOf(objectId) !== latex) return;
    saveCheck(objectId, latex, result);
    if (result.lineId) void startTurn({ type: "checked" }, objectId);
  };

  const submit = () => {
    const latex = draft.trim();
    if (!latex || !lesson) return;
    const existing = latestBoard.current
      .getDoc()
      .objects.find(
        (object) =>
          object.author === "learner" && object.kind === "math" && object.content.latex === latex,
      );
    const objectId = existing?.id ?? latestBoard.current.addLine(latex);
    write("learner", `I wrote ${latex}`, 1000);
    setDraft("");
    void check(objectId);
  };

  const setHelp = (help: HelpLevel) => {
    stop();
    setTurnProblem(null);
    updateLesson(boardId, (before) => ({ ...before, help }));
  };

  const askForHelp = () => void startTurn({ type: "help" }, currentCheck(checks)?.objectId ?? null);

  const reply = (text: string) => {
    write("learner", text, 1000);
    void startTurn({ type: "reply", text }, null);
  };

  useEffect(() => {
    if (checks === record.checks) return;
    updateLesson(boardId, (before) => ({ ...before, checks: settleChecks(before.checks, doc) }));
    turnNumber.current += 1;
    stopPlaying.current?.();
    stopPlaying.current = null;
    setTurn(null);
  }, [boardId, checks, doc, record.checks]);

  useEffect(
    () => () => {
      checkNumber.current += 1;
      turnNumber.current += 1;
      stopPlaying.current?.();
    },
    [],
  );

  /** Every line of the learner's working, checked or not. */
  const steps: LessonStep[] = doc.objects.flatMap((object) => {
    if (object.kind !== "math" || object.author !== "learner") return [];
    const { latex } = object.content;
    const checking = pending?.objectId === object.id && pending.latex === latex;
    const result = checks.find((item) => item.objectId === object.id)?.result ?? null;
    const status: StepStatus = checking ? "checking" : (result?.status ?? "unverified");
    return [{ objectId: object.id, latex, status, result: checking ? null : result }];
  });

  return {
    help: record.help,
    transcript: record.transcript,
    checks,
    steps,
    draft,
    turn,
    turnProblem,
    dismissProblem: () => setTurnProblem(null),
    setDraft,
    setHelp,
    submit,
    check: (objectId: string) => void check(objectId),
    askForHelp,
    reply,
    stop,
  };
}

export type LessonController = ReturnType<typeof useLesson>;
