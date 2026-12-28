import { BadgeCheck, CircleAlert, CircleDashed, LoaderCircle } from "lucide-react";

import type { StepStatus } from "@/lib/lesson/schema";
import { cn } from "@/lib/utils";

const statuses = {
  checking: { label: "Checking", icon: LoaderCircle, className: "text-muted-foreground" },
  verified: { label: "Verified (demo)", icon: BadgeCheck, className: "text-success" },
  "needs-correction": { label: "Needs correction", icon: CircleAlert, className: "text-caution" },
  unverified: { label: "Unverified", icon: CircleDashed, className: "text-muted-foreground" },
};

export function StepStatusLabel({ status }: { status: StepStatus }) {
  const { label, icon: Icon, className } = statuses[status];
  return (
    <span
      data-status={status}
      className={cn(
        "inline-flex items-center gap-1 text-xs font-semibold whitespace-nowrap",
        className,
      )}
    >
      <Icon
        className={cn("size-3.5", status === "checking" && "animate-spin")}
        aria-hidden="true"
      />
      {label}
    </span>
  );
}
