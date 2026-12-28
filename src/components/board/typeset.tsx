import katex from "katex";
import { useMemo } from "react";

import "katex/dist/katex.min.css";

/** Returns typeset markup, or null when the source cannot be read. */
export function typeset(latex: string): string | null {
  try {
    return katex.renderToString(latex, { throwOnError: true, displayMode: false });
  } catch {
    return null;
  }
}

export function Typeset({ latex }: { latex: string }) {
  const html = useMemo(() => typeset(latex), [latex]);
  // KaTeX escapes its input and blocks links and raw HTML by default.
  return html ? <span dangerouslySetInnerHTML={{ __html: html }} /> : <code>{latex}</code>;
}
