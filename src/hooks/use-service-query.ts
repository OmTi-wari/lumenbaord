import { useQuery } from "@tanstack/react-query";
import { useHydrated } from "@tanstack/react-router";

import { useDemoState } from "@/lib/demo-store";

/** Reads from a service again whenever the selected demo fixture changes. */
export function useServiceQuery<T>(key: string[], queryFn: () => Promise<T>) {
  const { scenarioId } = useDemoState();
  const hydrated = useHydrated();
  return useQuery({
    queryKey: ["service", scenarioId, ...key],
    queryFn,
    enabled: hydrated,
    retry: false,
    networkMode: "always",
  });
}
