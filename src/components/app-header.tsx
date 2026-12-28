import { Link } from "@tanstack/react-router";

import { BrandMark } from "@/components/brand-mark";
import { Button } from "@/components/ui/button";
import { useServiceQuery } from "@/hooks/use-service-query";
import { services } from "@/services";

export function AppHeader() {
  const { data: session } = useServiceQuery(["session"], services.identity.getSession);

  return (
    <header className="border-b bg-card">
      <div className="mx-auto flex h-14 max-w-6xl items-center justify-between gap-2 px-4 sm:h-16 sm:px-6">
        <BrandMark />
        <nav aria-label="Main" className="flex items-center gap-1">
          <Button asChild variant="ghost" className="hidden h-11 px-3 sm:inline-flex">
            <Link to="/boards">Your boards</Link>
          </Button>
          <Button asChild variant="ghost" className="h-11 px-3">
            <Link to="/pricing">Pricing</Link>
          </Button>
          <Button asChild variant="ghost" className="h-11 px-3">
            <Link to="/sign-in">
              {session?.kind === "learner" ? session.displayName : "Sign in"}
            </Link>
          </Button>
        </nav>
      </div>
    </header>
  );
}
