import { createFileRoute, Link } from "@tanstack/react-router";
import { TimerOff, WifiOff } from "lucide-react";

import { Notice } from "@/components/notice";
import { PreviewLabel } from "@/components/preview-label";
import { Button } from "@/components/ui/button";
import { useServiceQuery } from "@/hooks/use-service-query";
import { ServiceError, services } from "@/services";

const title = "Pricing | LumenBoard";
const description = "How LumenBoard plans are shaping up. Prices haven’t been announced.";

export const Route = createFileRoute("/pricing")({
  head: () => ({
    meta: [
      { title },
      { name: "description", content: description },
      { property: "og:title", content: title },
      { property: "og:description", content: description },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: PricingPage,
});

function PricingPage() {
  const {
    data: plans,
    error,
    isFetching,
    refetch,
  } = useServiceQuery(["plans"], services.billing.listPlans);
  const offline = error instanceof ServiceError && error.code === "offline";

  return (
    <main className="mx-auto w-full max-w-3xl flex-1 px-4 py-10 sm:px-6 lg:py-16">
      <div className="flex items-center gap-3">
        <h1 className="text-3xl font-semibold tracking-tight sm:text-4xl">Pricing</h1>
        <PreviewLabel />
      </div>
      <p className="mt-3 text-muted-foreground">
        Prices haven’t been set, and nothing can be bought in this demo.
      </p>
      <div className="mt-8">
        {isFetching && !plans ? (
          <p role="status" className="text-muted-foreground">
            Loading plans…
          </p>
        ) : error ? (
          <Notice
            icon={offline ? WifiOff : TimerOff}
            action={
              <Button size="lg" onClick={() => void refetch()}>
                Try again
              </Button>
            }
          >
            {offline ? "You’re offline, so plans can’t load." : "Plans took too long to load."}
          </Notice>
        ) : (
          <ul className="divide-y border-y">
            {plans?.map((plan) => (
              <li key={plan.id} className="grid gap-1 py-5 sm:grid-cols-[8rem_1fr_auto] sm:gap-4">
                <h2 className="font-semibold">{plan.name}</h2>
                <p>{plan.summary}</p>
                <p className="text-muted-foreground">{plan.priceLabel ?? "Price not set"}</p>
              </li>
            ))}
          </ul>
        )}
      </div>
      <Button asChild size="lg" className="mt-8">
        <Link to="/">Start a lesson</Link>
      </Button>
    </main>
  );
}
