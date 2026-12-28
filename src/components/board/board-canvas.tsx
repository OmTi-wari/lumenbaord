import {
  useEffect,
  useRef,
  useState,
  type KeyboardEvent,
  type PointerEvent as ReactPointerEvent,
  type RefObject,
} from "react";

import { BoardObjectView, strokePath } from "@/components/board/board-object";
import {
  boardToScreen,
  hitsObject,
  panBy,
  screenToBoard,
  topObjectAt,
  zoomAt,
  type MeasureObject,
  type Point,
  type Size,
} from "@/lib/board/geometry";
import type { BoardDoc, BoardObject, StrokePoint, Viewport } from "@/lib/board/schema";
import type { Tool } from "@/lib/board/tools";
import { cn } from "@/lib/utils";

type Gesture =
  | { kind: "draw"; pointerId: number; points: StrokePoint[]; simulatePressure: boolean }
  | { kind: "erase"; pointerId: number; last: Point; moved: boolean }
  | { kind: "pan"; pointerId: number; last: Point }
  | { kind: "move"; pointerId: number; id: string; start: Point; dx: number; dy: number }
  | { kind: "pinch"; distance: number; middle: Point };

interface BoardCanvasProps {
  canvasRef: RefObject<HTMLDivElement | null>;
  worldRef: RefObject<HTMLDivElement | null>;
  doc: BoardDoc;
  getDoc: () => BoardDoc;
  tool: Tool;
  selectedId: string | null;
  viewport: Viewport;
  size: Size;
  measure: MeasureObject;
  onViewportChange: (viewport: Viewport) => void;
  onStroke: (points: StrokePoint[], simulatePressure: boolean) => void;
  onErase: (id: string) => void;
  onMove: (id: string, dx: number, dy: number) => void;
  onDelete: (id: string) => void;
  onSelect: (id: string | null) => void;
  onEdit: (object: BoardObject) => void;
  onAddNote: (point: Point) => void;
  announce: (message: string) => void;
}

const ARROWS: Record<string, Point> = {
  ArrowLeft: { x: -1, y: 0 },
  ArrowRight: { x: 1, y: 0 },
  ArrowUp: { x: 0, y: -1 },
  ArrowDown: { x: 0, y: 1 },
};

const CURSORS: Record<Tool, string> = {
  select: "cursor-default",
  pen: "cursor-crosshair",
  eraser: "cursor-cell",
  pan: "cursor-grab active:cursor-grabbing",
};

export function BoardCanvas({
  canvasRef,
  worldRef,
  doc,
  getDoc,
  tool,
  selectedId,
  viewport,
  size,
  measure,
  onViewportChange,
  onStroke,
  onErase,
  onMove,
  onDelete,
  onSelect,
  onEdit,
  onAddNote,
  announce,
}: BoardCanvasProps) {
  const gesture = useRef<Gesture | null>(null);
  const touches = useRef(new Map<number, Point>());
  const penSeen = useRef(false);
  const keyboardStroke = useRef<StrokePoint[] | null>(null);
  const [draft, setDraft] = useState<{ points: StrokePoint[]; simulate: boolean } | null>(null);
  const [drag, setDrag] = useState<{ id: string; dx: number; dy: number } | null>(null);
  const [cursor, setCursor] = useState<Point | null>(null);

  // Several pointer events can arrive between two renders, so gestures read the newest view here.
  const view = useRef(viewport);
  view.current = viewport;
  const changeView = (next: Viewport) => {
    view.current = next;
    onViewportChange(next);
  };

  const screenPoint = (event: { clientX: number; clientY: number }): Point => {
    const rect = canvasRef.current?.getBoundingClientRect();
    return { x: event.clientX - (rect?.left ?? 0), y: event.clientY - (rect?.top ?? 0) };
  };
  const boardPoint = (event: { clientX: number; clientY: number }) =>
    screenToBoard(screenPoint(event), view.current, size);
  const tolerance = () => 8 / view.current.zoom;

  const handleWheel = useRef((_event: WheelEvent) => {});
  handleWheel.current = (event) => {
    event.preventDefault();
    const unit = event.deltaMode === 1 ? 16 : event.deltaMode === 2 ? 100 : 1;
    if (event.ctrlKey || event.metaKey) {
      const intensity = event.deltaMode === 0 && Math.abs(event.deltaY) < 50 ? 0.01 : 0.002;
      const factor = Math.exp(-event.deltaY * unit * intensity);
      changeView(zoomAt(view.current, size, screenPoint(event), view.current.zoom * factor));
      return;
    }
    const sideways = event.shiftKey && event.deltaX === 0;
    changeView(
      panBy(
        view.current,
        -(sideways ? event.deltaY : event.deltaX) * unit,
        sideways ? 0 : -event.deltaY * unit,
      ),
    );
  };
  useEffect(() => {
    const element = canvasRef.current;
    if (!element) return;
    const listener = (event: WheelEvent) => handleWheel.current(event);
    element.addEventListener("wheel", listener, { passive: false });
    return () => element.removeEventListener("wheel", listener);
  }, [canvasRef]);

  const cancelGesture = () => {
    gesture.current = null;
    setDraft(null);
    setDrag(null);
  };

  const pinchState = () => {
    const [a, b] = [...touches.current.values()];
    if (!a || !b) return null;
    return {
      distance: Math.max(Math.hypot(a.x - b.x, a.y - b.y), 1),
      middle: { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 },
    };
  };

  const eraseAt = (point: Point) => {
    const own = getDoc().objects.filter((object) => object.author === "learner");
    const target = topObjectAt(own, point, tolerance(), measure);
    if (target) onErase(target.id);
    else if (topObjectAt(getDoc().objects, point, tolerance(), measure)) {
      announce("Tutor marks can’t be erased.");
    }
  };

  /** Dragging removes strokes only, so sweeping past an equation leaves it alone. */
  const eraseAlong = (from: Point, to: Point) => {
    const steps = Math.max(1, Math.ceil(Math.hypot(to.x - from.x, to.y - from.y) / tolerance()));
    for (let step = 0; step <= steps; step += 1) {
      const point = {
        x: from.x + ((to.x - from.x) * step) / steps,
        y: from.y + ((to.y - from.y) * step) / steps,
      };
      for (const object of getDoc().objects) {
        if (object.kind !== "stroke" || object.author !== "learner") continue;
        if (hitsObject(object, point, tolerance(), measure)) onErase(object.id);
      }
    }
  };

  const handlePointerDown = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (event.button === 2) return;
    event.preventDefault();
    event.currentTarget.focus({ preventScroll: true });
    event.currentTarget.setPointerCapture(event.pointerId);
    setCursor(null);
    const at = screenPoint(event);
    if (event.pointerType === "touch") {
      touches.current.set(event.pointerId, at);
      if (touches.current.size === 2) {
        cancelGesture();
        const pinch = pinchState();
        if (pinch) gesture.current = { kind: "pinch", ...pinch };
        return;
      }
    }
    if (gesture.current) return;
    if (event.pointerType === "pen") penSeen.current = true;

    const { pointerId } = event;
    const point = boardPoint(event);
    const penEraser = event.pointerType === "pen" && (event.buttons & 32) !== 0;
    // Once a stylus is in use, a finger or resting palm moves the board instead of marking it.
    const fingerWithPen = event.pointerType === "touch" && penSeen.current && tool !== "select";

    if (event.button === 1 || tool === "pan" || fingerWithPen) {
      gesture.current = { kind: "pan", pointerId, last: at };
    } else if (tool === "eraser" || penEraser) {
      gesture.current = { kind: "erase", pointerId, last: point, moved: false };
    } else if (tool === "pen") {
      const simulatePressure = event.pointerType !== "pen";
      const points: StrokePoint[] = [[point.x, point.y, event.pressure || 0.5]];
      gesture.current = { kind: "draw", pointerId, points, simulatePressure };
      setDraft({ points, simulate: simulatePressure });
    } else {
      const target = topObjectAt(getDoc().objects, point, tolerance(), measure);
      onSelect(target?.id ?? null);
      if (target?.author === "learner") {
        gesture.current = { kind: "move", pointerId, id: target.id, start: point, dx: 0, dy: 0 };
      } else {
        gesture.current = { kind: "pan", pointerId, last: at };
      }
    }
  };

  const handlePointerMove = (event: ReactPointerEvent<HTMLDivElement>) => {
    const at = screenPoint(event);
    if (touches.current.has(event.pointerId)) touches.current.set(event.pointerId, at);
    const active = gesture.current;
    if (!active) return;

    if (active.kind === "pinch") {
      const next = pinchState();
      if (!next) return;
      const moved = panBy(
        view.current,
        next.middle.x - active.middle.x,
        next.middle.y - active.middle.y,
      );
      const zoom = moved.zoom * (next.distance / active.distance);
      changeView(zoomAt(moved, size, next.middle, zoom));
      gesture.current = { kind: "pinch", ...next };
      return;
    }
    if (active.pointerId !== event.pointerId) return;

    if (active.kind === "pan") {
      changeView(panBy(view.current, at.x - active.last.x, at.y - active.last.y));
      active.last = at;
    } else if (active.kind === "erase") {
      const point = boardPoint(event);
      if (Math.hypot(point.x - active.last.x, point.y - active.last.y) * view.current.zoom < 2) {
        return;
      }
      eraseAlong(active.last, point);
      active.last = point;
      active.moved = true;
    } else if (active.kind === "move") {
      const point = boardPoint(event);
      active.dx = point.x - active.start.x;
      active.dy = point.y - active.start.y;
      setDrag({ id: active.id, dx: active.dx, dy: active.dy });
    } else {
      const samples = event.nativeEvent.getCoalescedEvents?.() ?? [];
      for (const sample of samples.length ? samples : [event.nativeEvent]) {
        const point = boardPoint(sample);
        const last = active.points.at(-1);
        const moved = last ? Math.hypot(point.x - last[0], point.y - last[1]) : 1;
        if (moved * view.current.zoom >= 0.75) {
          active.points.push([point.x, point.y, sample.pressure || 0.5]);
        }
      }
      setDraft({ points: [...active.points], simulate: active.simulatePressure });
    }
  };

  const handlePointerUp = (event: ReactPointerEvent<HTMLDivElement>) => {
    touches.current.delete(event.pointerId);
    const active = gesture.current;
    if (!active) return;
    if (active.kind === "pinch") {
      if (touches.current.size < 2) gesture.current = null;
      return;
    }
    if (active.pointerId !== event.pointerId) return;
    if (active.kind === "draw") onStroke(active.points, active.simulatePressure);
    if (active.kind === "erase" && !active.moved) eraseAt(active.last);
    if (active.kind === "move" && Math.hypot(active.dx, active.dy) * view.current.zoom > 2) {
      onMove(active.id, active.dx, active.dy);
    }
    cancelGesture();
  };

  const handlePointerCancel = (event: ReactPointerEvent<HTMLDivElement>) => {
    touches.current.delete(event.pointerId);
    cancelGesture();
  };

  const keepVisible = (point: Point) => {
    const at = boardToScreen(point, view.current, size);
    const margin = 48;
    const dx = Math.max(0, margin - at.x) - Math.max(0, at.x - (size.width - margin));
    const dy = Math.max(0, margin - at.y) - Math.max(0, at.y - (size.height - margin * 2));
    if (dx || dy) changeView(panBy(view.current, dx, dy));
  };

  const moveCursor = (direction: Point, large: boolean) => {
    const step = (large ? 40 : 10) / view.current.zoom;
    const from = cursor ?? { x: view.current.cx, y: view.current.cy };
    const next = { x: from.x + direction.x * step, y: from.y + direction.y * step };
    setCursor(next);
    keepVisible(next);
    if (keyboardStroke.current) {
      keyboardStroke.current.push([next.x, next.y, 0.5]);
      setDraft({ points: [...keyboardStroke.current], simulate: false });
    }
  };

  const finishKeyboardStroke = (keep: boolean) => {
    const points = keyboardStroke.current;
    keyboardStroke.current = null;
    setDraft(null);
    if (points && keep) onStroke(points, false);
  };

  const settleKeyboardStroke = useRef(() => {});
  settleKeyboardStroke.current = () => {
    if (keyboardStroke.current) finishKeyboardStroke(true);
  };
  useEffect(() => () => settleKeyboardStroke.current(), [tool]);

  const applyToolAtCursor = () => {
    const at = cursor ?? { x: view.current.cx, y: view.current.cy };
    setCursor(at);
    if (tool === "eraser") {
      eraseAt(at);
    } else if (keyboardStroke.current) {
      finishKeyboardStroke(true);
    } else {
      keyboardStroke.current = [[at.x, at.y, 0.5]];
      setDraft({ points: keyboardStroke.current, simulate: false });
      announce("Pen down. Use the arrow keys to draw, then Space to finish.");
    }
  };

  const handleKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (event.ctrlKey || event.metaKey || event.altKey) return;
    const selected = doc.objects.find((object) => object.id === selectedId);
    const arrow = ARROWS[event.key];
    const marks = tool === "pen" || tool === "eraser";

    if (arrow) {
      if (marks) moveCursor(arrow, event.shiftKey);
      else if (tool === "select" && selected?.author === "learner") {
        const step = event.shiftKey ? 40 : 10;
        onMove(selected.id, arrow.x * step, arrow.y * step);
        keepVisible({ x: selected.x + arrow.x * step, y: selected.y + arrow.y * step });
      } else changeView(panBy(view.current, -arrow.x * 48, -arrow.y * 48));
    } else if (event.key === " " || event.key === "Enter") {
      if (marks) applyToolAtCursor();
      else if (selected?.author === "learner") onEdit(selected);
    } else if (event.key === "]" || event.key === "[") {
      const index = doc.objects.findIndex((object) => object.id === selectedId);
      const step = event.key === "]" ? 1 : -1;
      const start = index < 0 && step < 0 ? 0 : index;
      const next = doc.objects[(start + step + doc.objects.length) % doc.objects.length];
      if (!next) return;
      onSelect(next.id);
      keepVisible(next);
    } else if ((event.key === "Delete" || event.key === "Backspace") && selected) {
      onDelete(selected.id);
    } else if (event.key === "Escape") {
      finishKeyboardStroke(false);
      cancelGesture();
      setCursor(null);
      onSelect(null);
    } else return;
    event.preventDefault();
  };

  const origin = boardToScreen({ x: 0, y: 0 }, viewport, size);
  let dots = 24 * viewport.zoom;
  while (dots < 16) dots *= 2;
  while (dots > 48) dots /= 2;
  const crosshair = cursor && boardToScreen(cursor, viewport, size);

  return (
    <div
      ref={canvasRef}
      role="application"
      aria-label="Whiteboard"
      aria-describedby="board-keys"
      tabIndex={0}
      className={cn(
        "board-surface absolute inset-0 touch-none overflow-hidden select-none focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring",
        CURSORS[tool],
      )}
      style={{
        backgroundSize: `${dots}px ${dots}px`,
        backgroundPosition: `${origin.x - dots / 2}px ${origin.y - dots / 2}px`,
      }}
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerUp}
      onPointerCancel={handlePointerCancel}
      onKeyDown={handleKeyDown}
      onDoubleClick={(event) => {
        if (tool !== "select") return;
        const point = boardPoint(event);
        const target = topObjectAt(doc.objects, point, tolerance(), measure);
        if (!target) onAddNote(point);
        else if (target.author === "learner") onEdit(target);
      }}
    >
      <p id="board-keys" className="sr-only">
        Press P for pen, E for eraser, V to select or H to pan. Arrow keys move, Space draws or
        erases, and the square bracket keys step through objects. The steps list describes the board
        in words.
      </p>
      <div
        ref={worldRef}
        aria-hidden="true"
        className="pointer-events-none absolute top-0 left-0 isolate origin-top-left"
        style={{
          transform: `translate(${origin.x}px, ${origin.y}px) scale(${viewport.zoom})`,
        }}
      >
        {doc.objects.map((object) => (
          <BoardObjectView
            key={object.id}
            object={object}
            selected={object.id === selectedId}
            dx={drag && [object.id, object.anchor?.id].includes(drag.id) ? drag.dx : 0}
            dy={drag && [object.id, object.anchor?.id].includes(drag.id) ? drag.dy : 0}
          />
        ))}
        {draft && (
          <svg
            className="absolute top-0 left-0 size-px overflow-visible fill-current"
            style={{ zIndex: 2_147_483_647 }}
          >
            <path d={strokePath(draft.points, 4, draft.simulate)} />
          </svg>
        )}
      </div>
      {crosshair && (
        <svg
          aria-hidden="true"
          className="pointer-events-none absolute size-8 -translate-1/2 stroke-ring"
          style={{ left: crosshair.x, top: crosshair.y }}
          viewBox="0 0 32 32"
        >
          <path d="M16 2v28M2 16h28" strokeWidth="2" />
        </svg>
      )}
    </div>
  );
}
