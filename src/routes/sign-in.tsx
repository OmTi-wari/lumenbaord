import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { z } from "zod";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useServiceQuery } from "@/hooks/use-service-query";
import { services } from "@/services";

const title = "Sign in | LumenBoard";
const description = "Sign in with an email code to keep your boards.";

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
  const [email, setEmail] = useState("");
  const [code, setCode] = useState("");
  const [localCode, setLocalCode] = useState<string | null>(null);
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const realSignIn = Boolean(services.identity.requestSignInCode);

  const finish = async (action: Promise<unknown>) => {
    await action;
    if (board) await navigate({ to: "/board/$id", params: { id: board } });
    else await navigate({ to: "/" });
  };

  const requestCode = async () => {
    if (!services.identity.requestSignInCode) return;
    setBusy(true);
    setMessage("");
    try {
      await services.identity.requestSignInCode(email);
      if (services.identity.readLocalSignInCode) {
        setLocalCode(await services.identity.readLocalSignInCode(email));
      }
      setMessage("Enter the sign-in code. No email was sent from this environment.");
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "The code could not be issued.");
    } finally {
      setBusy(false);
    }
  };

  const verify = async () => {
    if (!services.identity.verifySignIn) return;
    setBusy(true);
    setMessage("");
    try {
      const result = await services.identity.verifySignIn(email, code);
      await finish(Promise.resolve(result.session));
    } catch (error) {
      setMessage(
        error instanceof Error ? error.message : "Sign-in failed. Your draft is still here.",
      );
    } finally {
      setBusy(false);
    }
  };

  return (
    <main className="mx-auto w-full max-w-md flex-1 px-4 py-10 sm:px-6 lg:py-16">
      <div className="flex items-center gap-3">
        <h1 className="text-3xl font-semibold tracking-tight">
          {session?.kind === "learner" && `Signed in as ${session.displayName}`}
          {session?.kind === "expired" && "Sign in again"}
          {(!session || session.kind === "guest") && "Sign in"}
        </h1>
      </div>
      {realSignIn ? (
        <>
          <p className="mt-3 text-muted-foreground">
            Use an email code to keep boards with your account. Guest drafts stay in this browser
            until sign-in succeeds.
          </p>
          {session?.kind !== "learner" && (
            <form
              className="mt-8 grid gap-4"
              onSubmit={(event) => {
                event.preventDefault();
                if (code) void verify();
                else void requestCode();
              }}
            >
              <div className="grid gap-2">
                <Label htmlFor="email">Email</Label>
                <Input
                  id="email"
                  type="email"
                  autoComplete="email"
                  className="h-11"
                  value={email}
                  onChange={(event) => setEmail(event.target.value)}
                />
              </div>
              <div className="grid gap-2">
                <Label htmlFor="code">Sign-in code</Label>
                <Input
                  id="code"
                  inputMode="numeric"
                  autoComplete="one-time-code"
                  className="h-11"
                  value={code}
                  onChange={(event) => setCode(event.target.value)}
                />
              </div>
              {localCode && (
                <p className="text-sm text-muted-foreground">
                  Local test code: <span className="font-mono">{localCode}</span>
                </p>
              )}
              {message && (
                <p role="status" className="text-sm">
                  {message}
                </p>
              )}
              <Button size="lg" type="submit" disabled={busy || !email.trim()}>
                {code ? "Sign in" : "Send code"}
              </Button>
            </form>
          )}
        </>
      ) : (
        <>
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
          </div>
        </>
      )}
      {session?.kind === "learner" && (
        <Button
          size="lg"
          variant="ghost"
          className="mt-3"
          onClick={() => void finish(services.identity.signOut())}
        >
          Sign out
        </Button>
      )}
    </main>
  );
}
