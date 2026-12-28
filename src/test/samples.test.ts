import { describe, expect, it } from "vitest";

import { boardDocSchema } from "@/lib/board/schema";
import { lessonRecordSchema } from "@/lib/lesson/schema";

import board from "../../docs/handoff/samples/board-doc-v1.json";
import events from "../../docs/handoff/samples/events.json";

describe("handoff samples", () => {
  it("keeps the BoardDoc version 1 sample readable, with every kind of object", () => {
    const doc = boardDocSchema.parse(board);
    expect(new Set(doc.objects.map((object) => object.kind)).size).toBe(5);
  });

  it("keeps the lesson sample readable", () => {
    expect(lessonRecordSchema.parse(events.lessonRecord).checks).toHaveLength(1);
  });
});
