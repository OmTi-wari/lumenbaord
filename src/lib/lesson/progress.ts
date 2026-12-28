import type { BoardDoc } from "@/lib/board/schema";

import { unverified, type LessonLine, type LessonRecord, type StepCheck } from "./schema";

const lineOnBoard = (doc: BoardDoc, objectId: string) => {
  const object = doc.objects.find((item) => item.id === objectId);
  return object?.kind === "math" ? object.content.latex : null;
};

/** A check only counts while its line still says exactly what was checked. */
export function settleChecks(checks: StepCheck[], doc: BoardDoc): StepCheck[] {
  const stale = (check: StepCheck) =>
    check.result.lineId !== null && lineOnBoard(doc, check.objectId) !== check.latex;
  if (!checks.some(stale)) return checks;
  return checks.map((check) =>
    stale(check)
      ? { ...check, result: unverified("This line changed after it was checked. Check it again.") }
      : check,
  );
}

export const verifiedLines = (checks: StepCheck[]): string[] =>
  checks.flatMap(({ result }) =>
    result.status === "verified" && result.lineId ? [result.lineId] : [],
  );

/** The latest line that was really compared, which the tutor talks about next. */
export const currentCheck = (checks: StepCheck[]): StepCheck | undefined =>
  checks.filter(({ result }) => result.lineId !== null).at(-1);

/** Sample steps that make sense now. They are offered without saying which are right. */
export function nextSamples(lines: LessonLine[], checks: StepCheck[]): string[] {
  const verified = verifiedLines(checks);
  const next = lines.filter(
    (line) => !verified.includes(line.id) && line.requires.some((id) => verified.includes(id)),
  );
  if (verified.length > 0) return next.map((line) => line.latex);
  return lines.filter((line) => line.requires.length === 0).map((line) => line.latex);
}

export interface Recap {
  mistake: StepCheck | null;
  corrected: StepCheck;
  solved: boolean;
}

export function recapOf({ checks }: LessonRecord, lines: LessonLine[]): Recap | null {
  const firstSteps = lines.filter((line) => line.requires.length === 0).map((line) => line.id);
  const lastLine = lines.at(-1)?.id;
  const corrected = checks
    .filter(
      ({ result }) =>
        result.status === "verified" && result.lineId && firstSteps.includes(result.lineId),
    )
    .at(-1);
  if (!corrected) return null;
  return {
    corrected,
    mistake: checks.filter(({ result }) => result.status === "needs-correction").at(-1) ?? null,
    solved: verifiedLines(checks).some((id) => id === lastLine),
  };
}
