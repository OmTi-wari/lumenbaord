import { Typeset } from "@/components/board/typeset";
import type { CheckResult } from "@/lib/lesson/schema";

/** The two lines that were compared, what shows the difference, and the rule behind it. */
export function CheckDetail({ detail }: { detail: NonNullable<CheckResult["detail"]> }) {
  return (
    <dl className="grid grid-cols-[minmax(0,1fr)] gap-4 text-sm">
      <div className="grid grid-cols-[repeat(2,minmax(0,1fr))] gap-px overflow-hidden rounded-md border bg-border">
        <div className="bg-card p-3">
          <dt className="text-xs text-muted-foreground">Line before</dt>
          <dd className="mt-1 overflow-x-auto text-lg">
            <Typeset latex={detail.before} />
          </dd>
        </div>
        <div className="bg-card p-3">
          <dt className="text-xs text-muted-foreground">Your line</dt>
          <dd className="mt-1 overflow-x-auto text-lg">
            <Typeset latex={detail.yours} />
          </dd>
        </div>
      </div>
      <div>
        <dt className="font-semibold">Compared</dt>
        <dd className="mt-1">{detail.evidence}</dd>
      </div>
      <div>
        <dt className="font-semibold">Rule</dt>
        <dd className="mt-1">
          {detail.rule}
          <span className="mt-2 block text-lg">
            <Typeset latex={detail.ruleMath} />
          </span>
        </dd>
      </div>
    </dl>
  );
}
