import { useDemoState } from "@/lib/demo-store";
import { services } from "@/services";

export function useDemoScenarios() {
  const { scenarioId } = useDemoState();
  return {
    selectedId: scenarioId,
    options: services.demo.listStates(),
    select: (id: string) => services.demo.select(id),
  };
}
