import type { MoveReviewInsight } from "@/lib/chess/game-review";

export const LEGACY_MISTAKE_LIBRARY_KEY = "chessanvil.mistakes.v1";
export const MISTAKE_LIBRARY_KEY = "chessanvil.mistakes.v2";
export const MAX_MISTAKES = 120;
const MAX_TEXT = 600;
const DAY_MS = 86_400_000;

export type MistakeQuality = "inaccuracy" | "mistake" | "blunder";

export interface StoredMistake {
  id: string;
  fingerprint: string;
  createdAt: string;
  lastSeenAt: string;
  fen: string;
  playedMove: string;
  bestMove: string;
  bestMoveSan: string | null;
  quality: MistakeQuality;
  lossCp: number;
  pattern: MoveReviewInsight["pattern"];
  patternLabel: string;
  explanation: string;
  openingSlug: string | null;
  openingName: string | null;
  occurrences: number;
  attempts: number;
  successes: number;
  streak: number;
  intervalDays: number;
  nextReviewAt: string;
  lastAttemptAt: string | null;
}

export interface MistakeLibraryFile {
  version: 2;
  items: StoredMistake[];
}

function safeIso(value: unknown, fallback: string): string {
  return typeof value === "string" && Number.isFinite(Date.parse(value))
    ? value
    : fallback;
}

function safeText(value: unknown, max = MAX_TEXT): string {
  return typeof value === "string" ? value.slice(0, max) : "";
}

function isMistakeQuality(value: unknown): value is MistakeQuality {
  return value === "inaccuracy" || value === "mistake" || value === "blunder";
}

const MISTAKE_PATTERNS = new Set<StoredMistake["pattern"]>([
  "missed-mate",
  "mate-threat",
  "back-rank-danger",
  "fork-threat",
  "pinned-piece",
  "trapped-piece",
  "loose-piece",
  "overloaded-defender",
  "missed-capture",
  "premature-queen",
  "opening-decision",
  "endgame-technique",
  "calculation",
]);

function safePattern(value: unknown): StoredMistake["pattern"] {
  return typeof value === "string" &&
    MISTAKE_PATTERNS.has(value as StoredMistake["pattern"])
    ? (value as StoredMistake["pattern"])
    : "calculation";
}

function normalizeItem(
  value: unknown,
  now = new Date().toISOString(),
): StoredMistake | null {
  if (!value || typeof value !== "object") return null;
  const raw = value as Partial<StoredMistake>;
  if (
    !safeText(raw.id, 120) ||
    !safeText(raw.fen, 220) ||
    !safeText(raw.bestMove, 12)
  ) {
    return null;
  }
  if (!isMistakeQuality(raw.quality)) return null;
  const fingerprint =
    safeText(raw.fingerprint, 320) ||
    `${raw.fen}|${raw.playedMove ?? ""}|${raw.bestMove}`;
  const attempts = Math.max(
    0,
    Math.min(9999, Math.trunc(Number(raw.attempts) || 0)),
  );
  const successes = Math.max(
    0,
    Math.min(attempts, Math.trunc(Number(raw.successes) || 0)),
  );
  const createdAt = safeIso(raw.createdAt, now);
  const lastSeenAt = safeIso(raw.lastSeenAt, createdAt);
  const intervalDays = Math.max(
    0,
    Math.min(60, Math.trunc(Number(raw.intervalDays) || 0)),
  );
  const lastAttemptAt = raw.lastAttemptAt
    ? safeIso(raw.lastAttemptAt, lastSeenAt)
    : null;
  const scheduleAnchor = lastAttemptAt ?? lastSeenAt ?? createdAt;
  const fallbackDue = new Date(
    Date.parse(scheduleAnchor) + Math.max(1, intervalDays) * DAY_MS,
  ).toISOString();
  return {
    id: safeText(raw.id, 120),
    fingerprint,
    createdAt,
    lastSeenAt,
    fen: safeText(raw.fen, 220),
    playedMove: safeText(raw.playedMove, 24),
    bestMove: safeText(raw.bestMove, 12),
    bestMoveSan: raw.bestMoveSan ? safeText(raw.bestMoveSan, 32) : null,
    quality: raw.quality,
    lossCp: Math.max(0, Math.min(20_000, Number(raw.lossCp) || 0)),
    pattern: safePattern(raw.pattern),
    patternLabel: safeText(raw.patternLabel, 80) || "Calculation",
    explanation: safeText(raw.explanation),
    openingSlug: raw.openingSlug ? safeText(raw.openingSlug, 100) : null,
    openingName: raw.openingName ? safeText(raw.openingName, 120) : null,
    occurrences: Math.max(1, Math.min(999, Number(raw.occurrences) || 1)),
    attempts,
    successes,
    streak: Math.max(0, Math.min(100, Math.trunc(Number(raw.streak) || 0))),
    intervalDays,
    nextReviewAt: safeIso(raw.nextReviewAt, fallbackDue),
    lastAttemptAt,
  };
}

export function normalizeMistakeLibrary(value: unknown): StoredMistake[] {
  const now = new Date().toISOString();
  const rawItems = Array.isArray(value)
    ? value
    : value &&
        typeof value === "object" &&
        Array.isArray((value as Partial<MistakeLibraryFile>).items)
      ? ((value as Partial<MistakeLibraryFile>).items ?? [])
      : [];
  const seen = new Set<string>();
  const result: StoredMistake[] = [];
  for (const raw of rawItems) {
    const item = normalizeItem(raw, now);
    if (!item || seen.has(item.fingerprint)) continue;
    seen.add(item.fingerprint);
    result.push(item);
    if (result.length >= MAX_MISTAKES) break;
  }
  return result;
}

export function readMistakeLibrary(): StoredMistake[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(MISTAKE_LIBRARY_KEY);
    if (!raw) return [];
    return normalizeMistakeLibrary(JSON.parse(raw));
  } catch {
    return [];
  }
}

export function writeMistakeLibrary(items: StoredMistake[]): StoredMistake[] {
  const normalized = normalizeMistakeLibrary(items).slice(0, MAX_MISTAKES);
  if (typeof window !== "undefined") {
    try {
      const file: MistakeLibraryFile = { version: 2, items: normalized };
      window.localStorage.setItem(MISTAKE_LIBRARY_KEY, JSON.stringify(file));
    } catch {
      // Local training state is best-effort and must never break the board.
    }
  }
  return normalized;
}

export function fingerprintForMistake(
  fen: string,
  playedMove: string,
  bestMove: string,
): string {
  const stableFen = fen.trim().split(/\s+/).slice(0, 4).join(" ");
  return `${stableFen}|${playedMove}|${bestMove}`;
}

export function mistakesFromReview(
  insights: MoveReviewInsight[],
  opening: { slug: string; name: string } | null,
  now = new Date(),
): StoredMistake[] {
  const timestamp = now.toISOString();
  return insights
    .filter(
      (
        item,
      ): item is MoveReviewInsight & {
        quality: MistakeQuality;
        bestMoveUci: string;
      } =>
        (item.quality === "inaccuracy" ||
          item.quality === "mistake" ||
          item.quality === "blunder") &&
        Boolean(item.bestMoveUci),
    )
    .map((item) => {
      const fingerprint = fingerprintForMistake(
        item.beforeFen,
        item.san,
        item.bestMoveUci,
      );
      return {
        id: `mistake-${fingerprint.length.toString(36)}-${Math.abs(simpleHash(fingerprint)).toString(36)}`,
        fingerprint,
        createdAt: timestamp,
        lastSeenAt: timestamp,
        fen: item.beforeFen,
        playedMove: item.san,
        bestMove: item.bestMoveUci,
        bestMoveSan: item.bestMoveSan,
        quality: item.quality,
        lossCp: item.lossCp,
        pattern: item.pattern,
        patternLabel: item.patternLabel,
        explanation: item.explanation,
        openingSlug: opening?.slug ?? null,
        openingName: opening?.name ?? null,
        occurrences: 1,
        attempts: 0,
        successes: 0,
        streak: 0,
        intervalDays: 0,
        nextReviewAt: timestamp,
        lastAttemptAt: null,
      };
    });
}

function simpleHash(value: string): number {
  let hash = 0;
  for (let index = 0; index < value.length; index += 1) {
    hash = (hash * 31 + value.charCodeAt(index)) | 0;
  }
  return hash;
}

export function mergeMistakes(
  current: StoredMistake[],
  incoming: StoredMistake[],
): StoredMistake[] {
  const byFingerprint = new Map(
    current.map((item) => [item.fingerprint, item]),
  );
  for (const item of incoming) {
    const existing = byFingerprint.get(item.fingerprint);
    if (existing) {
      byFingerprint.set(item.fingerprint, {
        ...existing,
        lastSeenAt: item.lastSeenAt,
        occurrences: Math.min(999, existing.occurrences + 1),
        lossCp: Math.max(existing.lossCp, item.lossCp),
        explanation: item.explanation,
        pattern: item.pattern,
        patternLabel: item.patternLabel,
      });
    } else {
      byFingerprint.set(item.fingerprint, item);
    }
  }
  return [...byFingerprint.values()]
    .sort((a, b) => Date.parse(b.lastSeenAt) - Date.parse(a.lastSeenAt))
    .slice(0, MAX_MISTAKES);
}

export function scheduleAttempt(
  mistake: StoredMistake,
  solved: boolean,
  now = new Date(),
): StoredMistake {
  const attempts = mistake.attempts + 1;
  const successes = mistake.successes + (solved ? 1 : 0);
  const streak = solved ? mistake.streak + 1 : 0;
  const intervalDays = solved
    ? Math.min(
        60,
        mistake.intervalDays <= 0
          ? 1
          : Math.max(2, Math.round(mistake.intervalDays * 2.4)),
      )
    : 1;
  const due = new Date(now.getTime() + intervalDays * DAY_MS);
  return {
    ...mistake,
    attempts,
    successes,
    streak,
    intervalDays,
    lastAttemptAt: now.toISOString(),
    nextReviewAt: due.toISOString(),
  };
}

export function dueMistakes(
  items: StoredMistake[],
  now = new Date(),
): StoredMistake[] {
  const nowMs = now.getTime();
  return [...items]
    .filter((item) => Date.parse(item.nextReviewAt) <= nowMs)
    .sort((a, b) => {
      const severity = { blunder: 3, mistake: 2, inaccuracy: 1 } as const;
      return (
        severity[b.quality] - severity[a.quality] ||
        b.occurrences - a.occurrences ||
        b.lossCp - a.lossCp
      );
    });
}

export function mistakePatternCounts(
  items: StoredMistake[],
): Array<{ pattern: StoredMistake["pattern"]; label: string; count: number }> {
  const counts = new Map<
    StoredMistake["pattern"],
    { label: string; count: number }
  >();
  for (const item of items) {
    const current = counts.get(item.pattern) ?? {
      label: item.patternLabel,
      count: 0,
    };
    current.count += item.occurrences;
    counts.set(item.pattern, current);
  }
  return [...counts.entries()]
    .map(([pattern, value]) => ({ pattern, ...value }))
    .sort((a, b) => b.count - a.count);
}
