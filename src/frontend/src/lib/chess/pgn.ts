/**
 * Bounded PGN interchange parser/writer.
 *
 * ChessMettle consumes the main line only, but real PGNs often contain nested
 * recursive annotation variations (RAVs), comments, NAGs and escaped tag
 * values. The parser therefore tokenizes those structures instead of trying
 * to remove a single parenthesis layer with a regex.
 */

import type { Color, MoveRecord } from "@/lib/chess/types";

export interface PgnHeaders {
  Event?: string;
  Site?: string;
  Date?: string;
  Round?: string;
  White?: string;
  Black?: string;
  Result?: string;
  FEN?: string;
  SetUp?: string;
  [key: string]: string | undefined;
}

export interface ParsedPgn {
  headers: PgnHeaders;
  moves: string[];
  /** Result token carried by movetext, when present. */
  movetextResult?: string;
}

export const PGN_PARSE_LIMITS = {
  maxChars: 2_000_000,
  maxVariationDepth: 64,
  maxMainlineTokens: 100_000,
} as const;

const RESULT_TOKENS = new Set(["1-0", "0-1", "1/2-1/2", "*"]);
const TAG_LINE = /^\s*\[([A-Za-z0-9_]+)\s+"((?:\\.|[^"\\])*)"\]\s*$/;

function unescapeTagValue(value: string): string {
  return value.replace(/\\([\\"])/g, "$1");
}

function parseHeaders(pgn: string): { headers: PgnHeaders; body: string } {
  const headers: PgnHeaders = {};
  const bodyLines: string[] = [];
  for (const line of pgn.split(/\r?\n/)) {
    const match = line.match(TAG_LINE);
    if (match) {
      headers[match[1]] = unescapeTagValue(match[2]);
    } else {
      bodyLines.push(line);
    }
  }
  return { headers, body: bodyLines.join("\n") };
}

/**
 * Return main-line tokens while discarding comments, NAGs and every RAV,
 * including arbitrarily nested RAVs up to a defensive depth limit.
 */
function tokenizeMainline(body: string): { tokens: string[]; result?: string } {
  const tokens: string[] = [];
  let result: string | undefined;
  let terminated = false;
  let token = "";
  let variationDepth = 0;
  let inBraceComment = false;
  let inLineComment = false;

  const flush = () => {
    const value = token.trim();
    token = "";
    if (!value || variationDepth > 0) return;
    // Move-number prefixes can be attached to SAN (e.g. 12...Nf6).
    const stripped = value
      .replace(/^\d+\.(?:\.\.)?/, "")
      .replace(/^\.{3}/, "")
      .trim();
    if (!stripped || /^\$\d+$/.test(stripped)) return;
    if (RESULT_TOKENS.has(stripped)) {
      if (terminated)
        throw new Error(
          "PGN contains more than one main-line termination marker.",
        );
      result = stripped;
      terminated = true;
      return;
    }
    // Some exporters attach a numeric annotation glyph directly to SAN.
    const withoutAttachedNag = stripped.replace(/\$\d+$/, "");
    if (!withoutAttachedNag) return;
    if (terminated) {
      throw new Error(
        `PGN contains movetext after the game termination marker: ${withoutAttachedNag}`,
      );
    }
    tokens.push(withoutAttachedNag);
    if (tokens.length > PGN_PARSE_LIMITS.maxMainlineTokens) {
      throw new Error("PGN contains too many main-line tokens.");
    }
  };

  for (let index = 0; index < body.length; index += 1) {
    const char = body[index];

    if (inLineComment) {
      if (char === "\n" || char === "\r") inLineComment = false;
      continue;
    }
    if (inBraceComment) {
      if (char === "}") inBraceComment = false;
      continue;
    }

    if (char === ";") {
      flush();
      inLineComment = true;
      continue;
    }
    if (char === "{") {
      flush();
      inBraceComment = true;
      continue;
    }
    if (char === "(") {
      flush();
      variationDepth += 1;
      if (variationDepth > PGN_PARSE_LIMITS.maxVariationDepth) {
        throw new Error("PGN variation nesting exceeds the supported limit.");
      }
      continue;
    }
    if (char === ")") {
      flush();
      if (variationDepth === 0)
        throw new Error("PGN contains an unmatched closing variation marker.");
      variationDepth -= 1;
      continue;
    }

    if (/\s/.test(char)) {
      flush();
      continue;
    }
    if (variationDepth === 0) token += char;
  }
  flush();

  if (inBraceComment)
    throw new Error("PGN contains an unterminated brace comment.");
  if (variationDepth !== 0)
    throw new Error("PGN contains an unterminated variation.");
  return { tokens, result };
}

export function parsePgn(pgn: string): ParsedPgn {
  if (pgn.length > PGN_PARSE_LIMITS.maxChars) {
    throw new Error("PGN exceeds the supported import size.");
  }
  const { headers, body } = parseHeaders(pgn);
  if (headers.Result !== undefined && !RESULT_TOKENS.has(headers.Result)) {
    throw new Error(
      `PGN Result tag contains an invalid value: ${headers.Result}`,
    );
  }
  const mainline = tokenizeMainline(body);
  if (headers.Result && !mainline.result) {
    throw new Error(
      "PGN with a Result tag must end with exactly one matching movetext termination marker.",
    );
  }
  if (headers.Result && mainline.result && headers.Result !== mainline.result) {
    throw new Error(
      `PGN Result tag (${headers.Result}) does not match movetext result (${mainline.result}).`,
    );
  }
  return { headers, moves: mainline.tokens, movetextResult: mainline.result };
}

export function resultFromHeaders(headers: PgnHeaders): string {
  return headers.Result ?? "*";
}

/** Render move records as a PGN movetext block. */
export interface MoveRow {
  moveNumber: number;
  white?: MoveRecord;
  black?: MoveRecord;
}

export function toPgnMovetext(history: MoveRecord[]): string {
  const parts: string[] = [];
  history.forEach((record, index) => {
    if (record.color === "white") {
      parts.push(`${record.moveNumber}.`);
    } else if (index === 0) {
      parts.push(`${record.moveNumber}...`);
    }
    parts.push(record.san);
  });
  return parts.join(" ");
}

function escapeTagValue(value: string): string {
  return value.replace(/\\/g, "\\\\").replace(/"/g, '\\"');
}

export function toPgn(history: MoveRecord[], headers: PgnHeaders = {}): string {
  const roster: PgnHeaders = {
    Event: "ChessMettle Casual Game",
    Site: "ChessMettle",
    Date: new Date().toISOString().slice(0, 10).replace(/-/g, "."),
    Round: "-",
    White: "Player",
    Black: "Engine",
    Result: "*",
    ...headers,
  };

  const tagLines = Object.entries(roster)
    .filter(([, value]) => value !== undefined)
    .map(([key, value]) => `[${key} "${escapeTagValue(String(value))}"]`)
    .join("\n");

  return `${tagLines}\n\n${toPgnMovetext(history)} ${roster.Result ?? "*"}\n`;
}

/** Group SAN history into numbered rows for the move list panel. */
export function toMoveRows(history: MoveRecord[]): MoveRow[] {
  const rows: MoveRow[] = [];
  for (const record of history) {
    const last = rows[rows.length - 1];
    if (record.color === "white" || !last || last.black) {
      rows.push({
        moveNumber: record.moveNumber,
        white: record.color === "white" ? record : undefined,
        black: record.color === "black" ? record : undefined,
      });
    } else {
      last.black = record;
    }
  }
  return rows;
}

export function oppositeColor(color: Color): Color {
  return color === "white" ? "black" : "white";
}
