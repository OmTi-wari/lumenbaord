import { useQueryClient } from "@tanstack/react-query";
import { useNavigate } from "@tanstack/react-router";
import { RotateCcw } from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useDemoScenarios } from "@/hooks/use-demo-scenarios";
import { resetDemo, setDemoState } from "@/lib/demo-store";
import { services } from "@/services";

export function DemoBar() {
  const { selectedId, options, select } = useDemoScenarios();
  const queryClient = useQueryClient();
  const navigate = useNavigate();

  const handleReset = async () => {
    // Leave the board first so its last save cannot land after the documents are cleared.
    await navigate({ to: "/" });
    const documents = await services.documents.takeAll().catch(() => null);
    const previous = resetDemo();
    void queryClient.resetQueries();
    toast("Demo reset. Your draft and boards were cleared.", {
      action: {
        label: "Undo",
        onClick: async () => {
          if (documents) await services.documents.restoreAll(documents).catch(() => undefined);
          setDemoState(previous);
          void queryClient.resetQueries();
        },
      },
    });
  };

  return (
    <aside aria-label="Demo controls" className="bg-primary text-primary-foreground">
      <div className="mx-auto flex h-11 max-w-6xl items-center gap-3 px-4 sm:px-6">
        <span className="rounded-sm bg-lumen px-1.5 py-0.5 text-xs font-semibold text-lumen-foreground">
          Demo
        </span>
        <Select value={selectedId} onValueChange={select}>
          <SelectTrigger
            aria-label="Demo state"
            className="h-11 w-auto gap-2 border-0 bg-transparent px-1 shadow-none focus:ring-lumen"
          >
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {options.map((option) => (
              <SelectItem key={option.id} value={option.id} className="min-h-10">
                {option.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <Button
          variant="ghost"
          className="ml-auto h-11 px-2 hover:bg-primary-foreground/10 hover:text-primary-foreground focus-visible:ring-lumen focus-visible:ring-offset-0"
          onClick={handleReset}
        >
          <RotateCcw aria-hidden="true" />
          Reset demo
        </Button>
      </div>
    </aside>
  );
}
