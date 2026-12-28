import { z } from "zod";

export const BOARD_SCHEMA_VERSION = 1;

const base = {
  id: z.string(),
  author: z.enum(["learner", "tutor"]),
  /** Top-left corner in board coordinates, whatever the zoom. */
  x: z.number(),
  y: z.number(),
  /** The document revision in which this object last changed. */
  revision: z.number().int(),
  /** Stacking order; higher is in front. */
  z: z.number().int(),
  createdAt: z.number(),
  /** Ties a tutor mark to one line. It follows the line and hides when the line changes. */
  anchor: z
    .object({ id: z.string(), latex: z.string(), dx: z.number(), dy: z.number() })
    .optional(),
};

export const strokeSchema = z.object({
  ...base,
  kind: z.literal("stroke"),
  content: z.object({
    /** [x, y, pressure], relative to the object's corner. */
    points: z.array(z.tuple([z.number(), z.number(), z.number()])).min(1),
    size: z.number().positive(),
    simulatePressure: z.boolean(),
    tone: z.enum(["amber"]).optional(),
    /** What the mark means, for the text step list. */
    label: z.string().optional(),
  }),
});

export const mathSchema = z.object({
  ...base,
  kind: z.literal("math"),
  content: z.object({ latex: z.string().min(1) }),
});

export const graphSchema = z.object({
  ...base,
  kind: z.literal("graph"),
  content: z.object({
    slope: z.number(),
    intercept: z.number(),
    xMin: z.number(),
    xMax: z.number(),
    xLabel: z.string(),
    yLabel: z.string(),
  }),
});

export const annotationSchema = z.object({
  ...base,
  kind: z.literal("annotation"),
  content: z.object({ text: z.string().min(1), width: z.number().positive() }),
});

export const clipSchema = z.object({
  ...base,
  kind: z.literal("clip"),
  content: z.object({
    origin: z.enum(["transcript", "source"]),
    label: z.string(),
    quote: z.string(),
  }),
});

export const boardObjectSchema = z.discriminatedUnion("kind", [
  strokeSchema,
  mathSchema,
  graphSchema,
  annotationSchema,
  clipSchema,
]);

export const boardDocSchema = z.object({
  schemaVersion: z.literal(BOARD_SCHEMA_VERSION),
  id: z.string(),
  revision: z.number().int(),
  updatedAt: z.number(),
  objects: z.array(boardObjectSchema),
});

/** Where this device is looking. Never part of the document. */
export const viewportSchema = z.object({
  /** Board coordinates shown at the centre of the view. */
  cx: z.number(),
  cy: z.number(),
  zoom: z.number().positive(),
});

export type BoardObject = z.infer<typeof boardObjectSchema>;
export type Stroke = z.infer<typeof strokeSchema>;
export type MathNode = z.infer<typeof mathSchema>;
export type LineGraph = z.infer<typeof graphSchema>;
export type Annotation = z.infer<typeof annotationSchema>;
export type PinnedClip = z.infer<typeof clipSchema>;
export type BoardDoc = z.infer<typeof boardDocSchema>;
export type Viewport = z.infer<typeof viewportSchema>;
export type StrokePoint = Stroke["content"]["points"][number];

/** What someone adds; the editor supplies ID, author, order and revision. */
export type NewObject =
  | Pick<Stroke, "kind" | "content">
  | Pick<MathNode, "kind" | "content">
  | Pick<LineGraph, "kind" | "content">
  | Pick<Annotation, "kind" | "content">
  | Pick<PinnedClip, "kind" | "content">;
