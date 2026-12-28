import type { TutorMark, TutorTurn } from "./schema";

interface TurnHandlers {
  onSay: (text: string, ms: number) => void;
  onMark: (mark: TutorMark) => void;
  onEnd: () => void;
}

/** Plays a turn cue by cue. After the returned function runs, no further handler is called. */
export function playTurn(turn: TutorTurn, handlers: TurnHandlers): () => void {
  let timer: ReturnType<typeof setTimeout> | undefined;
  let stopped = false;

  const play = (index: number) => {
    if (stopped) return;
    const cue = turn.cues[index];
    if (!cue) {
      stopped = true;
      handlers.onEnd();
      return;
    }
    if (cue.kind === "say") handlers.onSay(cue.text, cue.ms);
    if (cue.kind === "mark") handlers.onMark(cue.mark);
    // A handler may have stopped the turn.
    if (!stopped) timer = setTimeout(() => play(index + 1), cue.ms);
  };
  play(0);

  return () => {
    stopped = true;
    clearTimeout(timer);
  };
}
