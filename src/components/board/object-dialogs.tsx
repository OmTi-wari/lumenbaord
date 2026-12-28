import { useRef, useState, type FormEvent, type ReactNode } from "react";

import { LineGraphView } from "@/components/board/line-graph";
import { typeset } from "@/components/board/typeset";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import type { Point } from "@/lib/board/geometry";
import { formatLine, sampleGraph } from "@/lib/board/graph";
import type { Annotation, LineGraph, MathNode, NewObject } from "@/lib/board/schema";

export type OpenDialog =
  | { type: "math"; object?: MathNode }
  | { type: "annotation"; object?: Annotation; at?: Point }
  | { type: "graph"; object: LineGraph };

interface FormShellProps {
  title: string;
  description: string;
  submitLabel: string;
  canSubmit: boolean;
  onSubmit: () => void;
  children: ReactNode;
}

function FormShell(props: FormShellProps) {
  const submit = (event: FormEvent) => {
    event.preventDefault();
    if (props.canSubmit) props.onSubmit();
  };
  return (
    <form onSubmit={submit} className="grid grid-cols-[minmax(0,1fr)] gap-4">
      <DialogHeader className="text-left">
        <DialogTitle>{props.title}</DialogTitle>
        <DialogDescription>{props.description}</DialogDescription>
      </DialogHeader>
      {props.children}
      <Button type="submit" size="lg" disabled={!props.canSubmit}>
        {props.submitLabel}
      </Button>
    </form>
  );
}

const SYMBOLS: { label: string; name: string; insert: string; caret: number }[] = [
  { label: "a⁄b", name: "Fraction", insert: "\\frac{}{}", caret: 6 },
  { label: "x²", name: "Power", insert: "^{}", caret: 2 },
  { label: "√", name: "Square root", insert: "\\sqrt{}", caret: 6 },
  { label: "×", name: "Times", insert: "\\times ", caret: 7 },
  { label: "÷", name: "Divided by", insert: "\\div ", caret: 5 },
  { label: "≤", name: "At most", insert: "\\leq ", caret: 5 },
  { label: "≥", name: "At least", insert: "\\geq ", caret: 5 },
  { label: "π", name: "Pi", insert: "\\pi ", caret: 4 },
];

interface FormProps {
  onSubmit: (content: NewObject) => void;
}

function EquationForm({ object, onSubmit }: FormProps & { object?: MathNode | undefined }) {
  const [latex, setLatex] = useState(object?.content.latex ?? "");
  const input = useRef<HTMLInputElement>(null);
  const preview = latex.trim() ? typeset(latex) : null;
  const unreadable = latex.trim() !== "" && !preview;

  const insert = (text: string, caret: number) => {
    const field = input.current;
    const start = field?.selectionStart ?? latex.length;
    const end = field?.selectionEnd ?? latex.length;
    setLatex(latex.slice(0, start) + text + latex.slice(end));
    requestAnimationFrame(() => {
      field?.focus();
      field?.setSelectionRange(start + caret, start + caret);
    });
  };

  return (
    <>
      <FormShell
        title={object ? "Edit equation" : "Add an equation"}
        description="Type it as you would write it, such as 3x - 2 = 10. LaTeX works too."
        submitLabel={object ? "Save equation" : "Add equation"}
        canSubmit={Boolean(preview)}
        onSubmit={() => onSubmit({ kind: "math", content: { latex: latex.trim() } })}
      >
        <div className="grid gap-2">
          <Label htmlFor="equation">Equation</Label>
          <Input
            ref={input}
            id="equation"
            autoFocus
            autoComplete="off"
            autoCapitalize="none"
            spellCheck={false}
            value={latex}
            onChange={(event) => setLatex(event.target.value)}
            aria-invalid={unreadable}
            aria-describedby="equation-preview"
            className="h-11 bg-card text-base md:text-base"
          />
          <div className="flex flex-wrap gap-1">
            {SYMBOLS.map((symbol) => (
              <Button
                key={symbol.name}
                type="button"
                variant="secondary"
                className="size-10 p-0 text-base"
                aria-label={symbol.name}
                title={symbol.name}
                onClick={() => insert(symbol.insert, symbol.caret)}
              >
                {symbol.label}
              </Button>
            ))}
          </div>
        </div>
        <div
          id="equation-preview"
          aria-live="polite"
          className="flex min-h-20 items-center justify-center-safe overflow-x-auto rounded-md bg-card p-3 text-2xl"
        >
          {preview ? (
            <span dangerouslySetInnerHTML={{ __html: preview }} />
          ) : (
            <span className="text-sm text-muted-foreground">
              {unreadable ? "Not finished yet. Check the brackets." : "Your equation appears here."}
            </span>
          )}
        </div>
      </FormShell>
      {!object && (
        <div className="flex items-center justify-between gap-3 border-t pt-4 text-sm">
          <p>
            <span className="block font-semibold">Sample graph</span>
            {formatLine(sampleGraph)}
          </p>
          <Button
            variant="outline"
            size="lg"
            onClick={() => onSubmit({ kind: "graph", content: sampleGraph })}
          >
            Add graph
          </Button>
        </div>
      )}
    </>
  );
}

function NoteForm({ object, onSubmit }: FormProps & { object?: Annotation | undefined }) {
  const [text, setText] = useState(object?.content.text ?? "");
  return (
    <FormShell
      title={object ? "Edit note" : "Add a note"}
      description="Text you can move around the board."
      submitLabel={object ? "Save note" : "Add note"}
      canSubmit={text.trim() !== ""}
      onSubmit={() =>
        onSubmit({
          kind: "annotation",
          content: { text: text.trim(), width: object?.content.width ?? 280 },
        })
      }
    >
      <Textarea
        autoFocus
        aria-label="Note"
        value={text}
        onChange={(event) => setText(event.target.value)}
        className="min-h-28 bg-card text-base md:text-base"
      />
    </FormShell>
  );
}

function GraphForm({ object, onSubmit }: FormProps & { object: LineGraph }) {
  const [slope, setSlope] = useState(String(object.content.slope));
  const [intercept, setIntercept] = useState(String(object.content.intercept));
  const valid = [slope, intercept].every(
    (value) => value.trim() !== "" && Math.abs(Number(value)) <= 1000,
  );
  const content = { ...object.content, slope: Number(slope), intercept: Number(intercept) };
  return (
    <FormShell
      title="Edit line"
      description="The points and axes are worked out from these two numbers."
      submitLabel="Save graph"
      canSubmit={valid}
      onSubmit={() => onSubmit({ kind: "graph", content })}
    >
      <div className="grid grid-cols-2 gap-3">
        <div className="grid gap-2">
          <Label htmlFor="slope">Slope</Label>
          <Input
            id="slope"
            type="number"
            step="any"
            min={-1000}
            max={1000}
            value={slope}
            onChange={(event) => setSlope(event.target.value)}
            className="h-11 bg-card"
          />
        </div>
        <div className="grid gap-2">
          <Label htmlFor="intercept">Where it crosses y</Label>
          <Input
            id="intercept"
            type="number"
            step="any"
            min={-1000}
            max={1000}
            value={intercept}
            onChange={(event) => setIntercept(event.target.value)}
            className="h-11 bg-card"
          />
        </div>
      </div>
      <div className="flex justify-center overflow-hidden">
        {valid && <LineGraphView content={content} />}
      </div>
    </FormShell>
  );
}

interface ObjectDialogProps {
  open: OpenDialog | null;
  onClose: () => void;
  onSubmit: (content: NewObject) => void;
  /** Where focus goes once the dialog closes. */
  returnFocus: () => void;
}

export function ObjectDialog({ open, onClose, onSubmit, returnFocus }: ObjectDialogProps) {
  return (
    <Dialog open={open !== null} onOpenChange={(next) => !next && onClose()}>
      <DialogContent
        className="max-h-dvh grid-cols-[minmax(0,1fr)] overflow-y-auto"
        onCloseAutoFocus={(event) => {
          event.preventDefault();
          returnFocus();
        }}
      >
        {open?.type === "math" && <EquationForm object={open.object} onSubmit={onSubmit} />}
        {open?.type === "annotation" && <NoteForm object={open.object} onSubmit={onSubmit} />}
        {open?.type === "graph" && <GraphForm object={open.object} onSubmit={onSubmit} />}
      </DialogContent>
    </Dialog>
  );
}
