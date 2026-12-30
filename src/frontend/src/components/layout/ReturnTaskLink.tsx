import { useLocation } from "@tanstack/react-router";
import { useEffect, useState } from "react";

const STORAGE_KEY = "chessanvil.last-task-route.v1";
const SAFE_TASKS: Record<string, string> = {
  "/training": "Continue training",
  "/analysis": "Continue analysis",
  "/play/computer": "Continue playing",
  "/openings/repertoire": "Continue repertoire work",
  "/mistakes": "Continue mistake review",
  "/intelligence": "Continue intelligence review",
  "/puzzles": "Continue puzzles",
};

export function ReturnTaskLink() {
  const location = useLocation();
  const [previous, setPrevious] = useState<string | null>(null);
  useEffect(() => {
    let stored: string | null = null;
    try {
      stored = localStorage.getItem(STORAGE_KEY);
    } catch {
      stored = null;
    }
    if (stored && SAFE_TASKS[stored] && stored !== location.pathname)
      setPrevious(stored);
    else setPrevious(null);
    if (SAFE_TASKS[location.pathname]) {
      try {
        localStorage.setItem(STORAGE_KEY, location.pathname);
      } catch {
        /* local return cue is optional */
      }
    }
  }, [location.pathname]);
  if (!previous) return null;
  return (
    <div className="border-b border-border/70 bg-primary/5">
      <div className="mx-auto flex w-full max-w-7xl items-center justify-between gap-3 px-4 py-1.5 sm:px-6 sm:py-2 lg:px-8">
        <span className="text-[0.6875rem] text-muted-foreground sm:text-xs">
          <span className="sm:hidden">Resume last task</span>
          <span className="hidden sm:inline">
            Resume your last local ChessMettle task.
          </span>
        </span>
        <a
          href={previous}
          className="shrink-0 font-mono text-xs font-semibold uppercase tracking-wider text-primary underline"
        >
          {SAFE_TASKS[previous]}
        </a>
      </div>
    </div>
  );
}
