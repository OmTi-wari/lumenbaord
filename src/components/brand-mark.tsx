import { Link } from "@tanstack/react-router";

export function BrandMark() {
  return (
    <Link
      to="/"
      className="inline-flex h-11 items-center gap-2 rounded-md text-base font-semibold tracking-tight focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring sm:text-lg"
    >
      <svg viewBox="0 0 32 32" className="size-7 shrink-0" aria-hidden="true">
        <rect width="32" height="32" rx="7" className="fill-primary" />
        <path d="M8 7 25 15v10H16z" className="fill-lumen" />
        <circle cx="8" cy="7" r="2.5" className="fill-primary-foreground" />
      </svg>
      LumenBoard
    </Link>
  );
}
