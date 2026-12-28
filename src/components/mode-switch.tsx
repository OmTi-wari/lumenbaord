import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import { learningModes } from "@/lib/modes";
import type { LearningMode } from "@/services";

interface ModeSwitchProps {
  value: LearningMode;
  onChange: (mode: LearningMode) => void;
}

export function ModeSwitch({ value, onChange }: ModeSwitchProps) {
  return (
    <ToggleGroup
      type="single"
      aria-label="Type of help"
      value={value}
      onValueChange={(next) => {
        const mode = learningModes.find((item) => item.id === next);
        if (mode) onChange(mode.id);
      }}
      className="w-full justify-start gap-1 border-b p-2 sm:gap-1"
    >
      {learningModes.map((mode) => (
        <ToggleGroupItem
          key={mode.id}
          value={mode.id}
          className="h-11 flex-1 rounded-md px-2 text-sm text-muted-foreground data-[state=on]:bg-secondary data-[state=on]:font-semibold data-[state=on]:text-foreground sm:h-10 sm:flex-none sm:px-4"
        >
          {mode.label}
        </ToggleGroupItem>
      ))}
    </ToggleGroup>
  );
}
