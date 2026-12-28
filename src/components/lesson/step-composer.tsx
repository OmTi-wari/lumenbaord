import { useRef, useState, type MouseEvent } from "react";

import { typeset } from "@/components/board/typeset";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { findUnclear, replaceUnclear } from "@/lib/lesson/math";

interface StepComposerProps {
  draft: string;
  samples: string[];
  /** A sample whose last digit reads like a letter, while it is useful. */
  unclearSample: string | null;
  onDraft: (draft: string) => void;
  onSubmit: () => void;
}

export function StepComposer(props: StepComposerProps) {
  const { draft, samples, unclearSample, onDraft, onSubmit } = props;
  const [asLetter, setAsLetter] = useState<string | null>(null);
  const input = useRef<HTMLInputElement>(null);
  /** Keyboard users go on to the field; for touch that would open the on-screen keyboard. */
  const pick = (event: MouseEvent, value: string) => {
    onDraft(value);
    if (event.detail === 0) input.current?.focus();
  };
  const unclear = asLetter === draft ? null : findUnclear(draft);
  const readable = draft.trim() === "" || typeset(draft) !== null;
  const canCheck = draft.trim() !== "" && readable && !unclear;

  return (
    <form
      className="space-y-3"
      onSubmit={(event) => {
        event.preventDefault();
        if (!canCheck) return;
        onSubmit();
        // The button is about to be disabled, which would drop keyboard focus.
        if (event.currentTarget.contains(document.activeElement)) input.current?.focus();
      }}
    >
      <Label htmlFor="next-step" className="text-sm font-semibold">
        Your next step
      </Label>
      <div className="flex gap-2">
        <Input
          ref={input}
          id="next-step"
          autoComplete="off"
          autoCapitalize="none"
          spellCheck={false}
          placeholder="Type a line of math"
          value={draft}
          onChange={(event) => onDraft(event.target.value)}
          aria-invalid={!readable}
          aria-describedby="next-step-note"
          className="h-11 min-w-0 bg-card text-base md:text-base"
        />
        <Button type="submit" size="lg" disabled={!canCheck}>
          Check
        </Button>
      </div>
      {unclear && (
        <div role="group" aria-label="Unclear symbol" className="rounded-md bg-muted p-3 text-sm">
          <p>
            In{" "}
            <span className="font-semibold">
              {draft.slice(0, unclear.index)}
              <mark className="rounded-xs bg-lumen px-1 text-lumen-foreground">
                {unclear.symbol}
              </mark>
              {draft.slice(unclear.index + 1)}
            </span>
            , is that a {unclear.digit} or the letter {unclear.symbol}?
          </p>
          <div className="mt-2 flex gap-2">
            <Button
              type="button"
              className="h-11"
              onClick={(event) => pick(event, replaceUnclear(draft, unclear))}
            >
              It’s a {unclear.digit}
            </Button>
            <Button
              type="button"
              variant="outline"
              className="h-11"
              onClick={() => setAsLetter(draft)}
            >
              Letter {unclear.symbol}
            </Button>
          </div>
        </div>
      )}
      {!readable && (
        <p className="text-sm text-destructive" role="alert">
          That line isn’t finished yet. Check the brackets.
        </p>
      )}
      {samples.length > 0 && (
        <div>
          <p className="text-sm">Or start from a sample step. Some have mistakes.</p>
          <div className="mt-2 flex flex-wrap gap-2">
            {samples.map((sample) => (
              <Button
                key={sample}
                type="button"
                variant="outline"
                className="h-11 px-3"
                onClick={(event) => pick(event, sample)}
              >
                {sample}
              </Button>
            ))}
            {unclearSample && (
              <Button
                type="button"
                variant="outline"
                className="h-11 px-3"
                onClick={(event) => pick(event, unclearSample)}
              >
                {unclearSample}
                <span className="text-xs text-muted-foreground">unclear symbol</span>
              </Button>
            )}
          </div>
        </div>
      )}
      <p id="next-step-note" className="text-xs text-muted-foreground">
        Handwriting on the board isn’t read. Only typed lines and samples are checked.
      </p>
    </form>
  );
}
