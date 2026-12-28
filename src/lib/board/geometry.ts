import type { BoardObject, Stroke, Viewport } from "./schema";

export interface Point {
  x: number;
  y: number;
}
export interface Size {
  width: number;
  height: number;
}
export type Rect = Point & Size;
export type MeasureObject = (object: BoardObject) => Size;

export const MIN_ZOOM = 0.2;
export const MAX_ZOOM = 4;
/** Space kept clear for the floating controls. The bottom varies with what is showing there. */
const INSET = { top: 72, side: 32 };
export const DOCK_INSET = 104;

export const clampZoom = (zoom: number) => Math.min(MAX_ZOOM, Math.max(MIN_ZOOM, zoom));

export const boardToScreen = (point: Point, view: Viewport, size: Size): Point => ({
  x: (point.x - view.cx) * view.zoom + size.width / 2,
  y: (point.y - view.cy) * view.zoom + size.height / 2,
});

export const screenToBoard = (point: Point, view: Viewport, size: Size): Point => ({
  x: (point.x - size.width / 2) / view.zoom + view.cx,
  y: (point.y - size.height / 2) / view.zoom + view.cy,
});

/** Changes zoom while the board point under `anchor` stays where it is. */
export function zoomAt(view: Viewport, size: Size, anchor: Point, nextZoom: number): Viewport {
  const zoom = clampZoom(nextZoom);
  const fixed = screenToBoard(anchor, view, size);
  return {
    zoom,
    cx: fixed.x - (anchor.x - size.width / 2) / zoom,
    cy: fixed.y - (anchor.y - size.height / 2) / zoom,
  };
}

export const panBy = (view: Viewport, dx: number, dy: number): Viewport => ({
  ...view,
  cx: view.cx - dx / view.zoom,
  cy: view.cy - dy / view.zoom,
});

export function strokeSize(stroke: Stroke): Size {
  return {
    width: Math.max(...stroke.content.points.map((point) => point[0])),
    height: Math.max(...stroke.content.points.map((point) => point[1])),
  };
}

export function boundsOf(objects: BoardObject[], measure: MeasureObject): Rect | null {
  if (objects.length === 0) return null;
  const rects = objects.map((object) => ({ x: object.x, y: object.y, ...measure(object) }));
  const x = Math.min(...rects.map((rect) => rect.x));
  const y = Math.min(...rects.map((rect) => rect.y));
  return {
    x,
    y,
    width: Math.max(...rects.map((rect) => rect.x + rect.width)) - x,
    height: Math.max(...rects.map((rect) => rect.y + rect.height)) - y,
  };
}

export function fitRect(rect: Rect | null, size: Size, maxZoom = 1, bottom = DOCK_INSET): Viewport {
  if (!rect) return { cx: 0, cy: 0, zoom: 1 };
  const zoom = clampZoom(
    Math.min(
      maxZoom,
      (size.width - INSET.side * 2) / Math.max(rect.width, 1),
      (size.height - INSET.top - bottom) / Math.max(rect.height, 1),
    ),
  );
  return {
    zoom,
    cx: rect.x + rect.width / 2,
    cy: rect.y + rect.height / 2 + (bottom - INSET.top) / 2 / zoom,
  };
}

/** The part of the board that is visible and clear of the floating controls. */
export function clearArea(view: Viewport, size: Size, bottom = DOCK_INSET): Rect {
  const corner = screenToBoard({ x: 16, y: INSET.top }, view, size);
  return {
    ...corner,
    width: Math.max(0, size.width - 32) / view.zoom,
    height: Math.max(0, size.height - INSET.top - bottom) / view.zoom,
  };
}

export const overlaps = (a: Rect, b: Rect) =>
  a.x < b.x + b.width && b.x < a.x + a.width && a.y < b.y + b.height && b.y < a.y + a.height;

export const contains = (outer: Rect, inner: Rect) =>
  inner.x >= outer.x &&
  inner.y >= outer.y &&
  inner.x + inner.width <= outer.x + outer.width &&
  inner.y + inner.height <= outer.y + outer.height;

/** An empty place near the middle of the view, or below everything when there is none. */
export function findFreeSpot(size: Size, area: Rect, occupied: Rect[]): Point {
  const gap = 20;
  const centre = {
    x: area.x + (area.width - size.width) / 2,
    y: area.y + (area.height - size.height) / 2,
  };
  const candidates: Point[] = [centre];
  for (let x = area.x; x + size.width <= area.x + area.width; x += 24) {
    for (let y = area.y; y + size.height <= area.y + area.height; y += 24)
      candidates.push({ x, y });
  }
  const distance = (point: Point) => Math.hypot(point.x - centre.x, point.y - centre.y);
  const free = candidates
    .sort((a, b) => distance(a) - distance(b))
    .find((point) => {
      const padded = {
        x: point.x - gap,
        y: point.y - gap,
        width: size.width + gap * 2,
        height: size.height + gap * 2,
      };
      return !occupied.some((rect) => overlaps(padded, rect));
    });
  if (free) return free;
  return {
    x: Math.min(...occupied.map((rect) => rect.x)),
    y: Math.max(...occupied.map((rect) => rect.y + rect.height)) + gap * 2,
  };
}

/** Starts at `from` and moves down until nothing is in the way, so no one's work is covered. */
export function moveClear(from: Point, size: Size, occupied: Rect[]): Point {
  const gap = 8;
  let y = from.y;
  const blocked = () =>
    occupied.some((rect) =>
      overlaps(
        {
          x: from.x - gap,
          y: y - gap,
          width: size.width + gap * 2,
          height: size.height + gap * 2,
        },
        rect,
      ),
    );
  while (blocked()) y += 16;
  return { x: from.x, y };
}

function distanceToSegment(point: Point, a: Point, b: Point) {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const lengthSquared = dx * dx + dy * dy;
  const t = lengthSquared
    ? Math.max(0, Math.min(1, ((point.x - a.x) * dx + (point.y - a.y) * dy) / lengthSquared))
    : 0;
  return Math.hypot(point.x - a.x - t * dx, point.y - a.y - t * dy);
}

export function hitsObject(
  object: BoardObject,
  point: Point,
  tolerance: number,
  measure: MeasureObject,
): boolean {
  const local = { x: point.x - object.x, y: point.y - object.y };
  if (object.kind === "stroke") {
    const { points, size } = object.content;
    return points.some(([x, y], index) => {
      const [nextX, nextY] = points[index + 1] ?? [x, y];
      const reach = tolerance + size / 2;
      return distanceToSegment(local, { x, y }, { x: nextX, y: nextY }) <= reach;
    });
  }
  const { width, height } = measure(object);
  return local.x >= 0 && local.y >= 0 && local.x <= width && local.y <= height;
}

export function topObjectAt(
  objects: BoardObject[],
  point: Point,
  tolerance: number,
  measure: MeasureObject,
): BoardObject | undefined {
  return [...objects]
    .sort((a, b) => b.z - a.z)
    .find((object) => hitsObject(object, point, tolerance, measure));
}
