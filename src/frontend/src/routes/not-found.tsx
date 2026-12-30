/**
 * NotFoundPage — a genuine 404 for unknown routes. It is marked `noindex` so
 * crawlers never index it, and it offers real recovery paths back into the
 * published sections.
 */

import { ChessMettleLogo } from "@/components/brand/ChessMettleLogo";
import { useSeo } from "@/hooks/use-seo";
import { AVAILABLE_NAV } from "@/lib/site-config";
import { Link } from "@tanstack/react-router";
import { Compass, Swords } from "lucide-react";

export function NotFoundPage() {
  useSeo({
    title: "Page not found",
    description:
      "That page is not on the ChessMettle anvil. Head back to the board.",
    path: "/404",
    noindex: true,
  });

  return (
    <div
      className="mx-auto flex w-full max-w-3xl flex-col items-center px-4 py-20 text-center sm:px-6"
      data-ocid="not_found.page"
    >
      <span className="text-primary">
        <ChessMettleLogo className="h-16 w-16" title={null} />
      </span>
      <p className="label-eyebrow mt-6">Error 404</p>
      <h1 className="mt-2 font-display text-4xl font-bold uppercase tracking-tight sm:text-5xl">
        Off the board
      </h1>
      <p className="mt-4 max-w-md text-sm text-muted-foreground sm:text-base">
        This square is empty. The page you were looking for has not been forged
        yet, or the link has gone cold.
      </p>

      <div className="mt-8 flex flex-wrap justify-center gap-3">
        <Link
          to="/play"
          data-ocid="not_found.play_button"
          className="inline-flex items-center gap-2 rounded-sm bg-primary px-5 py-2.5 font-mono text-xs font-semibold uppercase tracking-wider text-primary-foreground shadow-forged-sm transition-snap hover:bg-primary/90"
        >
          <Swords className="h-4 w-4" aria-hidden="true" />
          Play the computer
        </Link>
        <Link
          to="/"
          data-ocid="not_found.home_button"
          className="inline-flex items-center gap-2 rounded-sm border-2 border-border px-5 py-2.5 font-mono text-xs font-semibold uppercase tracking-wider transition-snap hover:border-primary hover:text-primary"
        >
          <Compass className="h-4 w-4" aria-hidden="true" />
          Back to home
        </Link>
      </div>

      <nav
        className="mt-10 w-full border-t-2 border-border pt-6"
        aria-label="Available sections"
      >
        <p className="label-eyebrow mb-3">Published sections</p>
        <ul className="flex flex-wrap justify-center gap-2">
          {AVAILABLE_NAV.map((item) => (
            <li key={item.href}>
              <Link
                to={item.href}
                data-ocid={`not_found.${item.label.toLowerCase()}_link`}
                className="inline-flex rounded-sm border-2 border-border px-3 py-1.5 font-mono text-[0.6875rem] uppercase tracking-wider text-muted-foreground transition-snap hover:border-primary hover:text-primary"
              >
                {item.label}
              </Link>
            </li>
          ))}
        </ul>
      </nav>
    </div>
  );
}
