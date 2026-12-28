import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { z } from "zod";

import { PreviewLabel } from "@/components/preview-label";
import { Button } from "@/components/ui/button";
import { useServiceQuery } from "@/hooks/use-service-query";
import { services } from "@/services";

const title = "Sign in | LumenBoard";
const description = "Try LumenBoard as a demo learner. Real accounts aren’t available yet.";

export const Route = createFileRoute("/sign-in")({
  /** The board to go back to after signing in. */
  validateSearch: z.object({ board: z.string().optional() }),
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
  component: SignInPage,
});

function SignInPage() {
  const navigate = useNavigate();
  const { board } = Route.useSearch();
  const { data: session } = useServiceQuery(["session"], services.identity.getSession);

  const finish = async (action: Promise<unknown>) => {
    await action;
    if (board) await navigate({ to: "/board/$id", params: { id: board } });
    else await navigate({ to: "/" });
  };

  return (
    <main className="mx-auto w-full max-w-md flex-1 px-4 py-10 sm:px-6 lg:py-16">
      <div className="flex items-center gap-3">
        <h1 className="text-3xl font-semibold tracking-tight">
          {session?.kind === "learner" && `Signed in as ${session.displayName}`}
          {session?.kind === "expired" && "Sign in again"}
          {(!session || session.kind === "guest") && "Sign in"}
        </h1>
        <PreviewLabel />
      </div>
      <p className="mt-3 text-muted-foreground">
        Real accounts aren’t available yet. Pick a demo learner to see the app signed in.
      </p>
      <div className="mt-8 grid gap-3">
        <Button size="lg" onClick={() => void finish(services.identity.signInDemo("new"))}>
          Continue as a new learner
        </Button>
        <Button
          size="lg"
          variant="outline"
          onClick={() => void finish(services.identity.signInDemo("returning"))}
        >
          Continue as a returning learner
        </Button>
        {session?.kind === "learner" && (
          <Button
            size="lg"
            variant="ghost"
            onClick={() => void finish(services.identity.signOut())}
          >
            Sign out
          </Button>
        )}
      </div>
    </main>
  );
}
