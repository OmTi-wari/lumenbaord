import { History, PanelRight } from "lucide-react";
import { useEffect, useRef, useState, type KeyboardEvent } from "react";
import { toast } from "sonner";

import { BoardCanvas } from "@/components/board/board-canvas";
import { BoardHeader } from "@/components/board/board-header";
import { BoardRail } from "@/components/board/board-rail";
import { ExportDialog } from "@/components/board/export-dialog";
import { ObjectDialog, type OpenDialog } from "@/components/board/object-dialogs";
import { ReplayBar } from "@/components/board/replay-bar";
import { SaveProblem } from "@/components/board/save-problem";
import { SelectionBar } from "@/components/board/selection-bar";
import { ToolDock } from "@/components/board/tool-dock";
import { ZoomControls } from "@/components/board/zoom-controls";
import { CaptionBar } from "@/components/lesson/caption-bar";
import { LessonPanel } from "@/components/lesson/lesson-panel";
import { StepBadges } from "@/components/lesson/step-badges";
import { StepDetailDialog } from "@/components/lesson/step-detail-dialog";
import { TutorProblem } from "@/components/lesson/tutor-problem";
import { Button } from "@/components/ui/button";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";
import { TooltipProvider } from "@/components/ui/tooltip";
import { useBoardSave } from "@/hooks/use-board-save";
import { useLesson } from "@/hooks/use-lesson";
import { useMediaQuery } from "@/hooks/use-media-query";
import { useReturnFocus } from "@/hooks/use-return-focus";
import { useServiceQuery } from "@/hooks/use-service-query";
import {
  addObject,
  addTutorMark,
  createEditor,
  createLearnerObject,
  createStroke,
  redo,
  removeObject,
  restack,
  undo,
  updateObject,
  visibleDoc,
  type EditorState,
} from "@/lib/board/editor";
import {
  createBoardFile,
  createPicture,
  createStepsFile,
  type ExportFile,
  type ExportFormat,
} from "@/lib/board/export";
import {
  boundsOf,
  clearArea,
  contains,
  DOCK_INSET,
  findFreeSpot,
  fitRect,
  strokeSize,
  zoomAt,
  type MeasureObject,
  type Point,
  type Rect,
  type Size,
} from "@/lib/board/geometry";
import { GRAPH_SIZE } from "@/lib/board/graph";
import type { BoardObject, NewObject, PinnedClip, Viewport } from "@/lib/board/schema";
import { describeObject } from "@/lib/board/steps";
import { TOOL_KEYS, type Tool } from "@/lib/board/tools";
import { createTutorMark, nextLinePosition } from "@/lib/board/tutor-marks";
import type { TutorMark } from "@/lib/lesson/schema";
import { services, type Board, type LessonScript, type StoredBoard } from "@/services";

/** Used to place an object before it has been drawn and can be measured. */
const EXPECTED_SIZE: Record<BoardObject["kind"], Size> = {
  stroke: { width: 40, height: 40 },
  math: { width: 200, height: 48 },
  graph: GRAPH_SIZE,
  annotation: { width: 280, height: 72 },
  clip: { width: 240, height: 120 },
};

interface BoardEditorProps {
  board: Board;
  stored: StoredBoard;
  onReload: () => void;
}

export function BoardEditor({ board, stored, onReload }: BoardEditorProps) {
  const canvasRef = useRef<HTMLDivElement>(null);
  const areaRef = useRef<HTMLDivElement>(null);
  const worldRef = useRef<HTMLDivElement>(null);
  const [state, setState] = useState<EditorState>(() => createEditor(stored.doc));
  const current = useRef(state);
  const [tool, setTool] = useState<Tool>("pen");
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [dialog, setDialog] = useState<OpenDialog | null>(null);
  const [sheetOpen, setSheetOpen] = useState(false);
  const [message, setMessage] = useState("");
  const [size, setSize] = useState<Size>({ width: 0, height: 0 });
  const [viewport, setViewport] = useState<Viewport>(stored.viewport ?? { cx: 0, cy: 0, zoom: 1 });
  // One rail only: beside the board when there is room, otherwise in a sheet.
  const hasRail = useMediaQuery("(min-width: 64rem)");
  /** How many objects the replay shows, or null on the live board. */
  const [replay, setReplay] = useState<number | null>(null);
  const liveView = useRef<Viewport | null>(null);
  const [openStep, setOpenStep] = useState<string | null>(null);
  const [exported, setExported] = useState<ExportFile | null>(null);
  /** Objects just added, brought into view once they have been drawn and can be measured. */
  const [newlyAdded, setNewlyAdded] = useState<string[]>([]);
  const returnFocus = useReturnFocus();
  const [showCaptions, setShowCaptions] = useState(true);
  const turnShown = useRef(false);
  const placed = useRef(stored.viewport !== null);
  const { status, retry } = useBoardSave(state.doc, stored.storedRevision);
  const { data: courses } = useServiceQuery(["courses"], services.courses.list);

  const { data: session } = useServiceQuery(["tutoring", board.id], () =>
    services.tutoring.open(board.id),
  );
  // Kept while the demo state changes, so switching it does not close the lesson.
  const lastLesson = useRef<LessonScript | null>(null);
  if (session) lastLesson.current = session.lesson;
  const lesson = lastLesson.current;

  const doc = visibleDoc(state.doc);
  const getDoc = () => visibleDoc(current.current.doc);
  const title = board.kind === "blank" ? "Blank board" : board.question;
  const course = courses?.find((item) => item.boardIds.includes(board.id))?.title ?? "No course";
  const selected = doc.objects.find((object) => object.id === selectedId);

  const edit = (change: (state: EditorState) => EditorState) => {
    current.current = change(current.current);
    setState(current.current);
  };

  const elementOf = (id: string) =>
    worldRef.current?.querySelector<HTMLElement>(`[data-object-id="${CSS.escape(id)}"]`) ?? null;

  const measure: MeasureObject = (object) => {
    if (object.kind === "stroke") return strokeSize(object);
    const element = elementOf(object.id);
    return element
      ? { width: element.offsetWidth, height: element.offsetHeight }
      : EXPECTED_SIZE[object.kind];
  };

  useEffect(() => {
    const area = areaRef.current;
    if (!area) return;
    // The view keeps its centre, so rotating a device never moves what is on the board.
    const observer = new ResizeObserver(() =>
      setSize({ width: area.clientWidth, height: area.clientHeight }),
    );
    observer.observe(area);
    return () => observer.disconnect();
  }, []);

  // The replay and caption bars are taller than the dock, so more has to stay clear.
  const bottomInset = replay !== null ? 176 : turnShown.current ? 168 : DOCK_INSET;
  const fit = (bottom = bottomInset) =>
    setViewport(fitRect(boundsOf(doc.objects, measure), size, 1, bottom));

  useEffect(() => {
    if (placed.current || size.width === 0) return;
    placed.current = true;
    fit();
  });

  useEffect(() => {
    if (!placed.current || replay !== null) return;
    const timer = setTimeout(() => {
      // Losing the last view is harmless: the board opens fitted instead.
      services.documents.saveViewport(board.id, viewport).catch(() => undefined);
    }, 250);
    return () => clearTimeout(timer);
  }, [board.id, viewport, replay]);

  const chooseTool = (next: Tool) => {
    setTool(next);
    if (next !== "select") setSelectedId(null);
  };

  const reveal = (rect: Rect) => {
    if (contains(clearArea(viewport, size, bottomInset), rect)) return;
    setViewport(fitRect(rect, size, viewport.zoom, bottomInset));
  };

  useEffect(() => {
    if (newlyAdded.length === 0) return;
    const area = boundsOf(
      doc.objects.filter((object) => newlyAdded.includes(object.id)),
      measure,
    );
    setNewlyAdded([]);
    if (area) reveal(area);
  });

  const leaveReplay = () => {
    if (liveView.current) setViewport(liveView.current);
    liveView.current = null;
    setReplay(null);
  };

  const add = (added: NewObject, at?: Point) => {
    leaveReplay();
    const expected = EXPECTED_SIZE[added.kind];
    const occupied = getDoc().objects.map((object) => ({
      x: object.x,
      y: object.y,
      ...measure(object),
    }));
    const spot = at ?? findFreeSpot(expected, clearArea(viewport, size), occupied);
    const object = createLearnerObject(current.current.doc, added, spot);
    edit((before) => addObject(before, object));
    setTool("select");
    setSelectedId(object.id);
    setNewlyAdded([object.id]);
    setMessage(`Added. ${describeObject(object)}`);
  };

  const addLine = (latex: string) => {
    leaveReplay();
    const position = nextLinePosition(getDoc(), latex, measure);
    const line = createLearnerObject(
      current.current.doc,
      { kind: "math", content: { latex } },
      position,
    );
    edit((before) => addObject(before, line));
    setNewlyAdded([line.id]);
    return line.id;
  };

  const drawMark = (mark: TutorMark, lineId: string | null) => {
    const shown = getDoc();
    const lines = shown.objects.filter((object) => object.kind === "math");
    const line = lineId ? lines.find((object) => object.id === lineId) : lines.at(-1);
    const object = createTutorMark(shown, mark, line ?? null, measure, elementOf);
    if (!object) return;
    edit((before) => addTutorMark(before, object));
    setNewlyAdded(line && mark.type !== "math" ? [line.id, object.id] : [object.id]);
    setMessage(`Tutor added. ${describeObject(object)}`);
  };

  const controller = useLesson(board.id, lesson, state.doc, {
    getDoc: () => current.current.doc,
    addLine,
    drawMark,
  });

  // The tutor's bar takes room above the dock, so the latest line may have to move up.
  const tutorBar = controller.turn !== null || controller.turnProblem !== null;
  useEffect(() => {
    const line = current.current.doc.objects.filter((object) => object.kind === "math").at(-1);
    if (tutorBar && line) setNewlyAdded([line.id]);
  }, [tutorBar]);

  turnShown.current = tutorBar;

  const stopTutor = useRef(controller.stop);
  stopTutor.current = controller.stop;
  const tutorTalking = controller.turn !== null;
  useEffect(() => {
    if (!tutorTalking) return;
    // A turn is short, so reaching Stop with Tab can take too long. Escape works from anywhere.
    const onKeyDown = (event: globalThis.KeyboardEvent) => {
      if (event.key !== "Escape" || event.defaultPrevented) return;
      if (document.querySelector('[role="dialog"][data-state="open"]')) return;
      const onStop = document.activeElement?.closest("[data-caption-bar]");
      stopTutor.current();
      if (onStop) canvasRef.current?.focus();
    };
    // Before the board's own Escape, which marks the event as handled.
    window.addEventListener("keydown", onKeyDown, { capture: true });
    return () => window.removeEventListener("keydown", onKeyDown, { capture: true });
  }, [tutorTalking]);

  const startReplay = () => {
    controller.stop();
    liveView.current = viewport;
    setSelectedId(null);
    setSheetOpen(false);
    setReplay(doc.objects.length);
    fit(176);
  };

  const jumpTo = (position: number) => {
    setReplay(position);
    const object = doc.objects[position - 1];
    if (object) reveal({ x: object.x, y: object.y, ...measure(object) });
  };

  const showStep = (objectId: string) => {
    returnFocus.remember();
    setOpenStep(objectId);
  };

  const submitDialog = (content: NewObject) => {
    if (!dialog) return;
    const { object } = dialog;
    if (object) {
      edit((before) =>
        updateObject(before, object.id, (item) => ({ ...item, ...content }) as BoardObject),
      );
    } else {
      add(content, dialog.type === "annotation" ? dialog.at : undefined);
    }
    setDialog(null);
  };

  const editObject = (object: BoardObject) => {
    if (object.kind === "math") setDialog({ type: "math", object });
    if (object.kind === "annotation") setDialog({ type: "annotation", object });
    if (object.kind === "graph") setDialog({ type: "graph", object });
  };

  const remove = (id: string) => {
    const object = current.current.doc.objects.find((item) => item.id === id);
    if (object?.author === "tutor") {
      setMessage("Tutor marks can’t be removed.");
      return;
    }
    edit((before) => removeObject(before, id));
    if (selectedId === id) setSelectedId(null);
    setMessage("Removed.");
  };

  const stepHistory = (direction: "undo" | "redo") => {
    const available = current.current[direction].length > 0;
    if (available) edit(direction === "undo" ? undo : redo);
    setMessage(available ? `${direction === "undo" ? "Undid" : "Redid"} one step.` : "");
  };

  const zoomBy = (factor: number) =>
    setViewport((view) =>
      zoomAt(view, size, { x: size.width / 2, y: size.height / 2 }, view.zoom * factor),
    );

  const show = (objectId: string) => {
    const object = doc.objects.find((item) => item.id === objectId);
    if (!object) return;
    leaveReplay();
    setTool("select");
    setSelectedId(object.id);
    setSheetOpen(false);
    reveal({ x: object.x, y: object.y, ...measure(object) });
  };

  const pin = (content: PinnedClip["content"]) => {
    setSheetOpen(false);
    add({ kind: "clip", content });
  };

  const exportAs = async (format: ExportFormat) => {
    try {
      if (format === "file") setExported(createBoardFile(current.current.doc, title));
      if (format === "steps") setExported(createStepsFile(getDoc(), title));
      if (format === "picture") {
        const bounds = boundsOf(getDoc().objects, measure);
        if (!bounds || !worldRef.current) {
          toast("There’s nothing on the board to export yet.");
          return;
        }
        leaveReplay();
        setSelectedId(null);
        await new Promise((resolve) => requestAnimationFrame(resolve));
        setExported(await createPicture(worldRef.current, bounds, title));
      }
    } catch {
      toast.error("The export didn’t work. Your board is unchanged; please try again.");
    }
  };

  const handleShortcut = (event: KeyboardEvent<HTMLElement>) => {
    const target = event.target as HTMLElement;
    // Dialogs and menus report their keys here too, although they sit outside this element.
    if (!event.currentTarget.contains(target) || target.closest("input, textarea")) return;
    const key = event.key.toLowerCase();
    if (replay !== null && !["+", "=", "-", "0"].includes(key)) return;
    if (event.ctrlKey || event.metaKey) {
      if (key === "z") stepHistory(event.shiftKey ? "redo" : "undo");
      else if (key === "y") stepHistory("redo");
      else return;
    } else if (event.altKey) return;
    else if (TOOL_KEYS[key]) chooseTool(TOOL_KEYS[key]);
    else if (key === "q") setDialog({ type: "math" });
    else if (key === "n") setDialog({ type: "annotation" });
    else if (key === "+" || key === "=") zoomBy(1.25);
    else if (key === "-") zoomBy(1 / 1.25);
    else if (key === "0") fit();
    else return;
    event.preventDefault();
  };

  const rail = (
    <BoardRail
      board={board}
      doc={doc}
      lessonPanel={
        lesson && (
          <LessonPanel
            boardId={board.id}
            lesson={lesson}
            controller={controller}
            onOpenStep={showStep}
            onPin={pin}
            onTutorStart={() => {
              leaveReplay();
              setSheetOpen(false);
            }}
          />
        )
      }
      lessonSource={lesson?.source ?? null}
      onShow={show}
      onPin={pin}
    />
  );
  // Panning is the only tool in a replay, which keeps it read-only.
  const shownDoc = replay === null ? doc : { ...doc, objects: doc.objects.slice(0, replay) };

  return (
    <TooltipProvider delayDuration={400}>
      <main className="flex h-[calc(100dvh-2.75rem)] flex-col">
        <BoardHeader
          course={course}
          title={title}
          status={status}
          onExport={(format) => void exportAs(format)}
        />
        {(status === "failed" || status === "conflict") && (
          <SaveProblem
            conflict={status === "conflict"}
            onRetry={() => void retry()}
            onReload={onReload}
            onExport={() => void exportAs("file")}
          />
        )}
        <div className="grid min-h-0 flex-1 lg:grid-cols-[minmax(0,3fr)_minmax(0,1fr)]">
          <section
            ref={areaRef}
            aria-label="Board"
            className="relative min-h-0 min-w-0"
            onKeyDown={handleShortcut}
          >
            <BoardCanvas
              canvasRef={canvasRef}
              worldRef={worldRef}
              doc={shownDoc}
              getDoc={getDoc}
              tool={replay === null ? tool : "pan"}
              selectedId={replay === null ? selectedId : null}
              viewport={viewport}
              size={size}
              measure={measure}
              onViewportChange={setViewport}
              onStroke={(points, simulatePressure) => {
                edit((before) =>
                  addObject(before, createStroke(before.doc, points, simulatePressure)),
                );
                setMessage("Stroke added.");
              }}
              onErase={remove}
              onMove={(id, dx, dy) =>
                edit((before) =>
                  updateObject(before, id, (object) => ({
                    ...object,
                    x: object.x + dx,
                    y: object.y + dy,
                  })),
                )
              }
              onDelete={remove}
              onSelect={(id) => {
                if (replay !== null) return;
                setSelectedId(id);
                const object = doc.objects.find((item) => item.id === id);
                if (object) {
                  setTool("select");
                  setMessage(`Selected. ${describeObject(object)}`);
                }
              }}
              onEdit={editObject}
              onAddNote={(at) => setDialog({ type: "annotation", at })}
              announce={setMessage}
            />
            {lesson && replay === null && (
              <StepBadges
                steps={controller.steps}
                doc={doc}
                viewport={viewport}
                size={size}
                measure={measure}
                onOpen={showStep}
              />
            )}
            <div className="absolute top-3 left-3 flex gap-1.5">
              <ZoomControls zoom={viewport.zoom} onZoom={zoomBy} onFit={() => fit()} />
              {replay === null && (
                <Button
                  variant="outline"
                  className="h-11.5 min-w-11 bg-card px-2.5 sm:px-3"
                  aria-label="Replay"
                  title="Replay"
                  disabled={doc.objects.length === 0}
                  onClick={startReplay}
                >
                  <History aria-hidden="true" />
                  <span className="hidden sm:inline">Replay</span>
                </Button>
              )}
            </div>
            {!hasRail && (
              <Sheet open={sheetOpen} onOpenChange={setSheetOpen}>
                <SheetTrigger asChild>
                  <Button variant="outline" className="absolute top-3 right-3 h-11.5 bg-card px-3">
                    <PanelRight aria-hidden="true" />
                    {lesson ? "Lesson" : "Transcript"}
                  </Button>
                </SheetTrigger>
                <SheetContent className="w-[88vw] max-w-sm p-0 pt-12">
                  <SheetTitle className="sr-only">Transcript and source</SheetTitle>
                  <SheetDescription className="sr-only">
                    The board in words, the lesson and your files.
                  </SheetDescription>
                  {rail}
                </SheetContent>
              </Sheet>
            )}
            <div className="pointer-events-none absolute inset-x-0 bottom-[max(0.75rem,env(safe-area-inset-bottom))] flex flex-col items-center gap-2 *:pointer-events-auto">
              {replay !== null && (
                <ReplayBar
                  doc={doc}
                  position={Math.min(replay, doc.objects.length)}
                  onPosition={setReplay}
                  onJump={jumpTo}
                  onBack={() => {
                    leaveReplay();
                    canvasRef.current?.focus();
                  }}
                />
              )}
              {controller.turn && (
                <CaptionBar
                  caption={controller.turn.caption}
                  showCaptions={showCaptions}
                  onToggleCaptions={() => setShowCaptions(!showCaptions)}
                  onStop={() => {
                    controller.stop();
                    canvasRef.current?.focus();
                  }}
                />
              )}
              {controller.turnProblem && replay === null && (
                <TutorProblem
                  boardId={board.id}
                  problem={controller.turnProblem}
                  onRetry={() => {
                    controller.turnProblem?.retry();
                    canvasRef.current?.focus();
                  }}
                  onDismiss={() => {
                    controller.dismissProblem();
                    canvasRef.current?.focus();
                  }}
                />
              )}
              {selected && replay === null && (
                <SelectionBar
                  object={selected}
                  onCheck={
                    lesson && selected.kind === "math"
                      ? () => controller.check(selected.id)
                      : undefined
                  }
                  onEdit={() => editObject(selected)}
                  onRestack={(to) => edit((before) => restack(before, selected.id, to))}
                  onDelete={() => {
                    remove(selected.id);
                    canvasRef.current?.focus();
                  }}
                />
              )}
              {replay === null && (
                <ToolDock
                  tool={tool}
                  canUndo={state.undo.length > 0}
                  canRedo={state.redo.length > 0}
                  onTool={chooseTool}
                  onEquation={() => setDialog({ type: "math" })}
                  onUndo={() => stepHistory("undo")}
                  onRedo={() => stepHistory("redo")}
                />
              )}
            </div>
            <p role="status" className="sr-only">
              {message}
            </p>
          </section>
          {hasRail && (
            <aside aria-label="Transcript and source" className="min-h-0 border-l bg-card">
              {rail}
            </aside>
          )}
        </div>
      </main>
      <StepDetailDialog
        step={controller.steps.find((step) => step.objectId === openStep)}
        onClose={() => setOpenStep(null)}
        onCloseAutoFocus={returnFocus.restore}
        onCheck={(objectId) => {
          setOpenStep(null);
          setSheetOpen(false);
          controller.check(objectId);
        }}
      />
      <ExportDialog
        file={exported}
        onClose={() => setExported(null)}
        onCloseAutoFocus={(event) => {
          event.preventDefault();
          document.querySelector<HTMLElement>('header [aria-label="Export"]')?.focus();
        }}
      />
      <ObjectDialog
        open={dialog}
        onClose={() => setDialog(null)}
        onSubmit={submitDialog}
        returnFocus={() => canvasRef.current?.focus()}
      />
    </TooltipProvider>
  );
}
