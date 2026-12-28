import { Link } from "@tanstack/react-router";
import type { ReactNode } from "react";

import { Button } from "@/components/ui/button";

interface BoardMessageProps {
  title: string;
  detail?: string;
  children?: ReactNode;
}

export function BoardMessage({ title, detail, children }: BoardMessageProps) {
  return (
    <main className="board-surface flex flex-1 flex-col items-center px-4 py-20 text-center">
      <h1 className="text-2xl font-semibold tracking-tight">{title}</h1>
      {detail && <p className="mt-2 max-w-md text-muted-foreground">{detail}</p>}
      {detail && (
        <div className="mt-6 flex flex-wrap justify-center gap-2">
          {children}
          <Button asChild size="lg" variant={children ? "outline" : "default"}>
            <Link to="/">Start a new board</Link>
          </Button>
        </div>
      )}
    </main>
  );
}
