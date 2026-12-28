import { toBlob } from "html-to-image";

import type { Rect } from "./geometry";
import type { BoardDoc } from "./schema";
import { boardSteps } from "./steps";

function downloadBlob(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 30_000);
}

export type ExportFormat = "picture" | "steps" | "file";

export interface ExportFile {
  format: ExportFormat;
  name: string;
  blob: Blob;
  /** The contents, for formats that can be read as text. */
  text: string;
}

/** Saves a finished file. Call it straight from a click: browsers block it after a wait. */
export async function deliverFile({ blob, name }: ExportFile) {
  const file = new File([blob], name, { type: blob.type });
  if (matchMedia("(pointer: coarse)").matches && navigator.canShare?.({ files: [file] })) {
    try {
      await navigator.share({ files: [file], title: name });
      return;
    } catch (error) {
      if (error instanceof DOMException && error.name === "AbortError") return;
    }
  }
  downloadBlob(blob, name);
}

const fileName = (title: string, extension: string) => {
  const slug = title
    .toLowerCase()
    .replace(/[^\p{L}\p{N}]+/gu, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 50);
  return `${slug || "board"}.${extension}`;
};

export function createBoardFile(doc: BoardDoc, title: string): ExportFile {
  const text = JSON.stringify(doc, null, 2);
  const blob = new Blob([text], { type: "application/json" });
  return { format: "file", name: fileName(title, "json"), blob, text };
}

export function createStepsFile(doc: BoardDoc, title: string): ExportFile {
  const lines = boardSteps(doc).map(
    (step, index) => `${index + 1}. ${step.author === "tutor" ? "Tutor" : "You"}: ${step.text}`,
  );
  const text = `${title}\n\n${lines.join("\n")}\n`;
  const blob = new Blob([text], { type: "text/plain;charset=utf-8" });
  return { format: "steps", name: fileName(title, "txt"), blob, text };
}

export async function createPicture(
  world: HTMLElement,
  bounds: Rect,
  title: string,
): Promise<ExportFile> {
  const margin = 32;
  const blob = await toBlob(world, {
    width: Math.ceil(bounds.width + margin * 2),
    height: Math.ceil(bounds.height + margin * 2),
    pixelRatio: Math.min(2, 8000 / Math.max(bounds.width, bounds.height, 1)),
    backgroundColor: getComputedStyle(document.body).backgroundColor,
    style: { transform: `translate(${margin - bounds.x}px, ${margin - bounds.y}px)` },
  });
  if (!blob) throw new Error("The picture could not be created.");
  return { format: "picture", name: fileName(title, "png"), blob, text: "" };
}
