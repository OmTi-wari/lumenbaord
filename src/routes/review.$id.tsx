import { createFileRoute, Link, notFound, useHydrated } from "@tanstack/react-router";
import { useEffect, useRef, useState, type FormEvent } from "react";

import { BoardMessage } from "@/components/board/board-message";
import { Typeset } from "@/components/board/typeset";
import { CheckDetail } from "@/components/lesson/check-detail";
import { StepStatusLabel } from "@/components/lesson/step-status";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { updateReview, useDemoState } from "@/lib/demo-store";
import { emptyReview, unverified, type CheckResult } from "@/lib/lesson/schema";
import { problemOf } from "@/lib/service-problem";
import { services } from "@/services";

const title = "Practice problem | LumenBoard";
const description = "Solve one more equation with brackets and check your answer.";

export const Route = createFileRoute("/review/$id")({
  loader: async ({ params }) => {
    const problem = await services.review.get(params.id);
    if (!problem) throw notFound();
    return problem;
  },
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
  component: ReviewPage,
  errorComponent: () => (
    <BoardMessage title="This problem didn’t open" detail="Go back to the start and try again." />
  ),
  notFoundComponent: () => (
    <BoardMessage title="This problem isn’t here" detail="It may have been removed or renamed." />
  ),
});

function ReviewPage() {
  const problem = Route.useLoaderData();
  const hydrated = useHydrated();
  const attempt = useDemoState().reviews[problem.id] ?? emptyReview;
  const [checking, setChecking] = useState(false);
  const [helpNote, setHelpNote] = useState<string | null>(null);
  /** Rises whenever an answer on its way no longer applies. */
  const request = useRef(0);

  useEffect(
    () => () => {
      request.current += 1;
    },
    [],
  );

  const change = (patch: Parameters<typeof updateReview>[1]) => {
    request.current += 1;
    setChecking(false);
    updateReview(problem.id, patch);
  };

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    if (!attempt.answer.trim() || checking) return;
    request.current += 1;
    const number = request.current;
    setChecking(true);
    updateReview(problem.id, { result: null });
    let result: CheckResult;
    try {
      result = await services.review.submit(problem.id, attempt.answer);
    } catch (error) {
      result = unverified(`${problemOf(error).reason}, so your answer wasn’t checked.`);
    }
    if (number !== request.current) return;
    setChecking(false);
    updateReview(problem.id, { result });
  };

  const askForHelp = async () => {
    // Asking is what makes the attempt guided, whether or not the hint arrives.
    updateReview(problem.id, { guided: true });
    setHelpNote(null);
    try {
      updateReview(problem.id, { hint: await services.review.getHint(problem.id) });
    } catch (error) {
      setHelpNote(`${problemOf(error).reason}, so there’s no hint yet.`);
    }
  };

  const { result } = attempt;
  return (
    <main className="mx-auto w-full max-w-2xl flex-1 px-4 py-8 sm:px-6 lg:py-14">
      <h1 className="text-3xl font-semibold tracking-tight sm:text-4xl">{problem.title}</h1>
      <p className="mt-3">
        Solve for x.{" "}
        <span className="font-semibold">
          {attempt.guided ? "Guided attempt" : "On your own so far"}
        </span>
      </p>
      <div className="board-surface mt-6 rounded-xl border border-input bg-card px-5 py-10 text-center text-3xl sm:text-4xl">
        <Typeset latex={problem.latex} />
      </div>

      <form onSubmit={submit} className="mt-6">
        <Label htmlFor="answer" className="font-semibold">
          Your answer
        </Label>
        <div className="mt-2 flex gap-2">
          <Input
            id="answer"
            autoComplete="off"
            autoCapitalize="none"
            placeholder="x ="
            disabled={!hydrated}
            value={attempt.answer}
            onChange={(event) =>
              change({
                answer: event.target.value,
                result: result && unverified("Your answer changed. Check it again."),
              })
            }
            className="h-11 max-w-48 bg-card text-base md:text-base"
          />
          <Button type="submit" size="lg" disabled={!attempt.answer.trim() || checking}>
            Check answer
          </Button>
        </div>
      </form>

      <div aria-live="polite">
        {(checking || result) && (
          <section className="mt-6 space-y-3 border-t pt-5" aria-label="Result">
            <StepStatusLabel status={checking || !result ? "checking" : result.status} />
            {result && <p>{result.message}</p>}
            {result?.status === "verified" && attempt.guided && (
              <p className="text-sm text-muted-foreground">You asked for help on this attempt.</p>
            )}
            {result?.detail && <CheckDetail detail={result.detail} />}
          </section>
        )}
        {attempt.hint && <p className="mt-6 rounded-md bg-muted p-4">{attempt.hint}</p>}
        {helpNote && <p className="mt-6 text-sm">{helpNote}</p>}
      </div>

      <div className="mt-8 flex flex-wrap gap-2">
        {!attempt.hint && (
          <Button variant="outline" size="lg" onClick={() => void askForHelp()}>
            Ask for help
          </Button>
        )}
        {(attempt.guided || result) && (
          <Button variant="outline" size="lg" onClick={() => change(emptyReview)}>
            Start a new attempt
          </Button>
        )}
        <Button asChild variant="ghost" size="lg">
          <Link to="/">Start another lesson</Link>
        </Button>
      </div>
    </main>
  );
}
