import { type ReplayedMove, replayPgn } from "@/lib/chess/analysis";
import { recognizeOpening } from "@/lib/chess/opening-recognition";
import { parsePgn } from "@/lib/chess/pgn";
import type { Color, Move } from "@/lib/chess/types";
import type { RepertoireEntry } from "@/lib/repertoire/repertoire";

export const MAX_PREP_GAMES = 60;
export const MAX_PREP_BYTES = 900_000;

export interface OpponentOpeningTendency {
  slug: string;
  name: string;
  eco: string;
  games: number;
  asWhite: number;
  asBlack: number;
  scorePercent: number | null;
  sampleLine: string[];
}

export interface RepertoirePrepGap {
  openingSlug: string;
  openingName: string;
  opponentGames: number;
  covered: boolean;
  colorNeeded: Color;
  note: string;
}

export interface TournamentPrepReport {
  opponent: string;
  games: number;
  recognized: number;
  whiteGames: number;
  blackGames: number;
  tendencies: OpponentOpeningTendency[];
  repertoireGaps: RepertoirePrepGap[];
  likelyWhite: OpponentOpeningTendency[];
  likelyBlack: OpponentOpeningTendency[];
  summary: string;
}

function splitGames(input: string): string[] {
  const text = input.slice(0, MAX_PREP_BYTES).replace(/\r\n/g, "\n").trim();
  if (!text) return [];
  const starts = [...text.matchAll(/^\[Event\s+"/gm)].map((m) => m.index ?? 0);
  if (starts.length <= 1) return [text];
  return starts
    .map((start, i) => text.slice(start, starts[i + 1] ?? text.length).trim())
    .filter(Boolean)
    .slice(0, MAX_PREP_GAMES);
}

function resultFor(
  headers: Record<string, string | undefined>,
  color: Color,
): number | null {
  const result = headers.Result ?? "*";
  if (result === "1/2-1/2") return 0.5;
  if (result === "1-0") return color === "white" ? 1 : 0;
  if (result === "0-1") return color === "black" ? 1 : 0;
  return null;
}

function normalize(value: string | undefined): string {
  return (value ?? "").trim().toLowerCase();
}

function uciLine(history: ReplayedMove[], max = 12): string[] {
  return history
    .slice(0, max)
    .map(
      (item) => `${item.move.from}${item.move.to}${item.move.promotion ?? ""}`,
    );
}

function openingHistory(
  history: ReplayedMove[],
): Pick<Move, "from" | "to" | "promotion">[] {
  return history.map((item) => item.move);
}

export function buildTournamentPrep(input: {
  pgnText: string;
  opponentName: string;
  repertoire: RepertoireEntry[];
}): TournamentPrepReport {
  const wanted = normalize(input.opponentName);
  const map = new Map<
    string,
    OpponentOpeningTendency & { points: number; scored: number }
  >();
  let whiteGames = 0;
  let blackGames = 0;
  let games = 0;
  let recognized = 0;

  for (const raw of splitGames(input.pgnText)) {
    const parsed = parsePgn(raw);
    const white = normalize(parsed.headers.White);
    const black = normalize(parsed.headers.Black);
    const color: Color | null = wanted
      ? white === wanted
        ? "white"
        : black === wanted
          ? "black"
          : null
      : null;
    if (!color) continue;
    const replayed = replayPgn(raw);
    if (replayed.error || !replayed.moves.length) continue;
    games += 1;
    if (color === "white") whiteGames += 1;
    else blackGames += 1;
    const opening = recognizeOpening(openingHistory(replayed.moves));
    if (!opening) continue;
    recognized += 1;
    const key = `${color}:${opening.slug}`;
    const current = map.get(key) ?? {
      slug: opening.slug,
      name: opening.name,
      eco: opening.eco,
      games: 0,
      asWhite: 0,
      asBlack: 0,
      scorePercent: null,
      sampleLine: uciLine(replayed.moves),
      points: 0,
      scored: 0,
    };
    current.games += 1;
    if (color === "white") current.asWhite += 1;
    else current.asBlack += 1;
    const result = resultFor(parsed.headers, color);
    if (result !== null) {
      current.points += result;
      current.scored += 1;
      current.scorePercent = Math.round(
        (current.points / current.scored) * 100,
      );
    }
    if (replayed.moves.length > current.sampleLine.length) {
      current.sampleLine = uciLine(replayed.moves);
    }
    map.set(key, current);
  }

  const tendencies = [...map.values()]
    .map(({ points: _points, scored: _scored, ...rest }) => rest)
    .sort((a, b) => b.games - a.games || a.name.localeCompare(b.name));

  const repertoireGaps = tendencies.slice(0, 12).map((item) => {
    const opponentColor: Color =
      item.asWhite >= item.asBlack ? "white" : "black";
    const colorNeeded: Color = opponentColor === "white" ? "black" : "white";
    const covered = input.repertoire.some(
      (entry) =>
        entry.openingSlug === item.slug &&
        (entry.color === colorNeeded || entry.color === "both"),
    );
    return {
      openingSlug: item.slug,
      openingName: item.name,
      opponentGames: item.games,
      covered,
      colorNeeded,
      note: covered
        ? "A saved repertoire line covers this recurring opening family."
        : `No saved ${colorNeeded} line currently covers this recurring opening family.`,
    } satisfies RepertoirePrepGap;
  });

  const display = input.opponentName.trim() || "Opponent";
  return {
    opponent: display.slice(0, 80),
    games,
    recognized,
    whiteGames,
    blackGames,
    tendencies,
    repertoireGaps,
    likelyWhite: tendencies.filter((item) => item.asWhite > 0).slice(0, 5),
    likelyBlack: tendencies.filter((item) => item.asBlack > 0).slice(0, 5),
    summary:
      games === 0
        ? "No matching games were found in the pasted PGN set."
        : `${games} local PGN game${games === 1 ? "" : "s"} matched; ${recognized} produced a bundled opening-family match.`,
  };
}
