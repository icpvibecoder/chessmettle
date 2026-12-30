import { ChessBoard } from "@/components/chess/ChessBoard";
import { PageLayout } from "@/components/layout/PageLayout";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { OPENINGS } from "@/data/openings";
import { getTool } from "@/data/tools";
import { useSeo } from "@/hooks/use-seo";
import { useStockfish } from "@/hooks/use-stockfish";
import { replayPgn } from "@/lib/chess/analysis";
import { PIECE_VALUES, parseFen, serializeFen } from "@/lib/chess/fen";
import {
  requireStrictFen,
  validateStrictFen,
} from "@/lib/chess/fen-validation";
import {
  applyGameMove,
  createInitialState,
  uciToMove,
} from "@/lib/chess/game-controller";
import { parsePgn } from "@/lib/chess/pgn";
import { buildPositionDNA } from "@/lib/chess/position-dna";
import { formatEvaluation } from "@/lib/chess/stockfish-adapter";
import { analyzeStructuralPosition } from "@/lib/chess/structural-position-engine";
import type { EngineEvaluation, EngineLevel } from "@/lib/chess/types";
import { useParams } from "@tanstack/react-router";
import { type ReactNode, useEffect, useId, useMemo, useState } from "react";

const TOOL_ANALYSIS_LEVEL: EngineLevel = {
  id: "tool-analysis",
  name: "Tool analysis",
  description: "Quick browser-side position review.",
  elo: 2200,
  depth: 9,
  moveTimeMs: 300,
  randomness: 0,
};

function NumberField({
  label,
  value,
  onChange,
  min,
}: {
  label: string;
  value: number;
  onChange: (value: number) => void;
  min?: number;
}) {
  const inputId = useId();

  return (
    <div className="block">
      <label className="label-eyebrow" htmlFor={inputId}>
        {label}
      </label>
      <Input
        id={inputId}
        className="mt-2 rounded-sm"
        type="number"
        min={min}
        value={value}
        onChange={(event) => onChange(Number(event.target.value))}
      />
    </div>
  );
}

function EloCalculator() {
  const [rating, setRating] = useState(1500);
  const [opponent, setOpponent] = useState(1500);
  const [score, setScore] = useState(0.5);
  const [k, setK] = useState(20);
  const expected = 1 / (1 + 10 ** ((opponent - rating) / 400));
  const change = k * (score - expected);
  return (
    <div className="grid gap-4 md:grid-cols-2">
      <NumberField label="Your rating" value={rating} onChange={setRating} />
      <NumberField
        label="Opponent rating"
        value={opponent}
        onChange={setOpponent}
      />
      <label htmlFor="elo-result">
        <span className="label-eyebrow">Result</span>
        <select
          id="elo-result"
          className="mt-2 h-10 w-full rounded-sm border-2 border-border bg-background px-3"
          value={score}
          onChange={(e) => setScore(Number(e.target.value))}
        >
          <option value={1}>Win</option>
          <option value={0.5}>Draw</option>
          <option value={0}>Loss</option>
        </select>
      </label>
      <NumberField label="K-factor" value={k} min={1} onChange={setK} />
      <div className="surface-engraved rounded-sm p-4 md:col-span-2">
        <p>
          Expected score: <strong>{(expected * 100).toFixed(1)}%</strong>
        </p>
        <p className="mt-1">
          Estimated rating change:{" "}
          <strong>
            {change >= 0 ? "+" : ""}
            {change.toFixed(1)}
          </strong>
        </p>
      </div>
    </div>
  );
}

interface RatingRow {
  id: string;
  opponent: number;
  score: number;
}

function RatingChangeCalculator() {
  const [rating, setRating] = useState(1600);
  const [k, setK] = useState(20);
  const [rows, setRows] = useState<RatingRow[]>([
    { id: "game-1", opponent: 1550, score: 1 },
    { id: "game-2", opponent: 1650, score: 0.5 },
    { id: "game-3", opponent: 1700, score: 0 },
  ]);
  let running = rating;
  const details = rows.map((row) => {
    const expected = 1 / (1 + 10 ** ((row.opponent - running) / 400));
    const change = k * (row.score - expected);
    running += change;
    return { ...row, expected, change, after: running };
  });
  const update = (index: number, patch: Partial<RatingRow>) =>
    setRows((current) =>
      current.map((row, i) => (i === index ? { ...row, ...patch } : row)),
    );
  return (
    <div>
      <div className="grid gap-4 sm:grid-cols-2">
        <NumberField
          label="Starting rating"
          value={rating}
          onChange={setRating}
        />
        <NumberField label="K-factor" value={k} min={1} onChange={setK} />
      </div>
      <div className="mt-5 space-y-3">
        {details.map((row, index) => (
          <div
            key={row.id}
            className="surface-engraved grid gap-3 rounded-sm p-3 sm:grid-cols-[1fr_1fr_auto]"
          >
            <NumberField
              label={`Opponent ${index + 1}`}
              value={row.opponent}
              onChange={(value) => update(index, { opponent: value })}
            />
            <label>
              <span className="label-eyebrow">Result</span>
              <select
                className="mt-2 h-10 w-full rounded-sm border-2 border-border bg-background px-3"
                value={row.score}
                onChange={(e) =>
                  update(index, { score: Number(e.target.value) })
                }
              >
                <option value={1}>Win</option>
                <option value={0.5}>Draw</option>
                <option value={0}>Loss</option>
              </select>
            </label>
            <div className="self-end pb-2 font-mono text-xs">
              {row.change >= 0 ? "+" : ""}
              {row.change.toFixed(1)}
            </div>
          </div>
        ))}
      </div>
      <div className="surface-forged mt-4 rounded-sm p-4">
        <p>
          Estimated final rating: <strong>{Math.round(running)}</strong>
        </p>
        <p className="mt-1 text-sm text-muted-foreground">
          Total estimated change: {running - rating >= 0 ? "+" : ""}
          {(running - rating).toFixed(1)}
        </p>
      </div>
    </div>
  );
}

function PerformanceRating() {
  const [opposition, setOpposition] = useState(1600);
  const [wins, setWins] = useState(3);
  const [draws, setDraws] = useState(2);
  const [losses, setLosses] = useState(5);
  const games = Math.max(1, wins + draws + losses);
  const raw = (wins + draws * 0.5) / games;
  const p = Math.min(0.99, Math.max(0.01, raw));
  const difference = -400 * Math.log10(1 / p - 1);
  const performance = opposition + difference;
  return (
    <div className="grid gap-4 md:grid-cols-2">
      <NumberField
        label="Average opposition"
        value={opposition}
        onChange={setOpposition}
      />
      <NumberField label="Wins" value={wins} min={0} onChange={setWins} />
      <NumberField label="Draws" value={draws} min={0} onChange={setDraws} />
      <NumberField label="Losses" value={losses} min={0} onChange={setLosses} />
      <div className="surface-engraved rounded-sm p-4 md:col-span-2">
        <p>
          Score: <strong>{(raw * 100).toFixed(1)}%</strong>
        </p>
        <p className="mt-1">
          Estimated performance rating:{" "}
          <strong>{Math.round(performance)}</strong>
        </p>
      </div>
    </div>
  );
}

const SAMPLE_PGN =
  '[Event "Casual Game"]\n[White "White"]\n[Black "Black"]\n\n1. e4 e5 2. Nf3 Nc6 3. Bc4';

function PgnViewer() {
  const [value, setValue] = useState(SAMPLE_PGN);
  const parsed = useMemo(() => parsePgn(value), [value]);
  return (
    <div>
      <Textarea
        className="min-h-48 rounded-sm font-mono text-xs"
        value={value}
        onChange={(e) => setValue(e.target.value)}
      />
      <div className="surface-engraved mt-4 rounded-sm p-4">
        <p className="label-eyebrow">Headers</p>
        <pre className="mt-2 overflow-auto text-xs">
          {JSON.stringify(parsed.headers, null, 2)}
        </pre>
        <p className="mt-4 label-eyebrow">Moves ({parsed.moves.length})</p>
        <p className="mt-2 font-mono text-sm">
          {parsed.moves.join(" ") || "No move text found."}
        </p>
      </div>
    </div>
  );
}

function PgnEditor() {
  const [value, setValue] = useState(SAMPLE_PGN);
  const result = useMemo(() => replayPgn(value), [value]);
  const parsed = useMemo(() => parsePgn(value), [value]);
  return (
    <div>
      <Textarea
        className="min-h-72 rounded-sm font-mono text-xs"
        value={value}
        onChange={(e) => setValue(e.target.value)}
        aria-label="PGN editor"
      />
      <div
        className={`mt-4 rounded-sm border-2 p-4 ${result.error ? "border-destructive/60" : "border-primary/50"}`}
      >
        <p className="font-display font-semibold uppercase">
          {result.error ? "Needs attention" : "Replay check passed"}
        </p>
        <p className="mt-1 text-sm text-muted-foreground">
          {result.error ??
            `${parsed.moves.length} moves parsed and replayed by ChessMettle's current rules engine.`}
        </p>
      </div>
    </div>
  );
}

const START_FEN = "rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1";

function FenViewer() {
  const [value, setValue] = useState(START_FEN);
  let parsed: ReturnType<typeof parseFen> | null = null;
  let error = "";
  try {
    parsed = parseFen(requireStrictFen(value));
  } catch (cause) {
    error =
      cause instanceof Error
        ? cause.message
        : "This FEN is not a legal position.";
  }
  return (
    <div>
      <Input
        className="rounded-sm font-mono text-xs"
        value={value}
        onChange={(e) => setValue(e.target.value)}
      />
      {error ? (
        <p className="mt-3 text-destructive">{error}</p>
      ) : (
        parsed && (
          <div className="surface-engraved mt-4 grid gap-3 rounded-sm p-4 sm:grid-cols-2">
            <p>
              Side to move: <strong>{parsed.turn}</strong>
            </p>
            <p>
              Pieces: <strong>{Object.keys(parsed.board).length}</strong>
            </p>
            <p>
              Castling: <strong>{parsed.castling}</strong>
            </p>
            <p>
              En passant: <strong>{parsed.enPassant}</strong>
            </p>
            <p>
              Halfmove clock: <strong>{parsed.halfmoveClock}</strong>
            </p>
            <p>
              Fullmove: <strong>{parsed.fullmoveNumber}</strong>
            </p>
          </div>
        )
      )}
    </div>
  );
}

function FenEditor() {
  const [value, setValue] = useState(START_FEN);
  const [turn, setTurn] = useState<"white" | "black">("white");
  const [castling, setCastling] = useState("KQkq");
  const [enPassant, setEnPassant] = useState("-");
  const [halfmove, setHalfmove] = useState(0);
  const [fullmove, setFullmove] = useState(1);
  const [error, setError] = useState("");
  const load = () => {
    try {
      const parsed = parseFen(requireStrictFen(value));
      setTurn(parsed.turn);
      setCastling(parsed.castling);
      setEnPassant(parsed.enPassant);
      setHalfmove(parsed.halfmoveClock);
      setFullmove(parsed.fullmoveNumber);
      setError("");
    } catch (cause) {
      setError(
        cause instanceof Error
          ? cause.message
          : "This FEN is not a legal position.",
      );
    }
  };
  const normalized = useMemo(() => {
    try {
      const parsed = parseFen(value);
      const candidate = serializeFen({
        ...parsed,
        turn,
        castling: castling.trim() || "-",
        enPassant: enPassant.trim() || "-",
        halfmoveClock: Math.max(0, halfmove),
        fullmoveNumber: Math.max(1, fullmove),
      });
      return requireStrictFen(candidate);
    } catch {
      return "";
    }
  }, [value, turn, castling, enPassant, halfmove, fullmove]);
  return (
    <div>
      <Textarea
        className="min-h-24 rounded-sm font-mono text-xs"
        value={value}
        onChange={(e) => setValue(e.target.value)}
      />
      <Button variant="outline" className="mt-2 rounded-sm" onClick={load}>
        Load fields
      </Button>
      {error && <p className="mt-2 text-sm text-destructive">{error}</p>}
      <div className="mt-4 grid gap-4 sm:grid-cols-2">
        <label>
          <span className="label-eyebrow">Side to move</span>
          <select
            className="mt-2 h-10 w-full rounded-sm border-2 border-border bg-background px-3"
            value={turn}
            onChange={(e) => setTurn(e.target.value as "white" | "black")}
          >
            <option value="white">White</option>
            <option value="black">Black</option>
          </select>
        </label>
        <label htmlFor="fen-castling">
          <span className="label-eyebrow">Castling</span>
          <Input
            id="fen-castling"
            className="mt-2 rounded-sm font-mono"
            value={castling}
            onChange={(e) => setCastling(e.target.value)}
          />
        </label>
        <label htmlFor="fen-en-passant">
          <span className="label-eyebrow">En passant</span>
          <Input
            id="fen-en-passant"
            className="mt-2 rounded-sm font-mono"
            value={enPassant}
            onChange={(e) => setEnPassant(e.target.value)}
          />
        </label>
        <NumberField
          label="Halfmove clock"
          value={halfmove}
          min={0}
          onChange={setHalfmove}
        />
        <NumberField
          label="Fullmove number"
          value={fullmove}
          min={1}
          onChange={setFullmove}
        />
      </div>
      <div className="surface-engraved mt-4 rounded-sm p-4">
        <p className="label-eyebrow">Normalized FEN</p>
        <p className="mt-2 break-all font-mono text-xs">
          {normalized || "Load a valid FEN first."}
        </p>
      </div>
    </div>
  );
}

function OpeningFinder() {
  const [value, setValue] = useState("e2e4 c7c5 g1f3");
  const moves = value.trim().split(/\s+/).filter(Boolean);
  const matches = OPENINGS.map((opening) => ({
    opening,
    line: [opening.mainLine, ...opening.variations].find((line) =>
      moves.every((move, index) => line.moves[index] === move),
    ),
  })).filter((item) => item.line);
  return (
    <div>
      <Input
        className="rounded-sm font-mono text-xs"
        value={value}
        onChange={(e) => setValue(e.target.value)}
        placeholder="e2e4 c7c5 g1f3"
      />
      <div className="mt-4 space-y-3">
        {matches.length ? (
          matches.map(({ opening, line }) => (
            <div
              key={`${opening.slug}-${line?.name}`}
              className="surface-engraved rounded-sm p-4"
            >
              <p className="font-display font-bold uppercase">{opening.name}</p>
              <p className="mt-1 text-sm text-muted-foreground">
                {line?.name}: {line?.note}
              </p>
            </div>
          ))
        ) : (
          <p className="text-sm text-muted-foreground">
            No curated line matches that exact prefix yet.
          </p>
        )}
      </div>
    </div>
  );
}

function PositionAnalyzer() {
  const [fen, setFen] = useState(START_FEN);
  const [evaluation, setEvaluation] = useState<EngineEvaluation | null>(null);
  const [error, setError] = useState("");
  const { evaluate, isReady, isThinking } = useStockfish();
  let state: ReturnType<typeof createInitialState> | null = null;
  try {
    state = createInitialState(requireStrictFen(fen));
  } catch {
    state = null;
  }
  const run = async () => {
    setError("");
    setEvaluation(null);
    try {
      const parsed = createInitialState(requireStrictFen(fen));
      const result = await evaluate(parsed.fen, TOOL_ANALYSIS_LEVEL, {
        mode: "deep",
        context: {
          fen: parsed.fen,
          origin: "fen",
          baseFen: parsed.fen,
          movesUci: [],
          historyComplete: false,
        },
      });
      setEvaluation(result);
    } catch {
      setError("Enter a FEN ChessMettle can load before running the engine.");
    }
  };
  return (
    <div className="grid gap-5 lg:grid-cols-[minmax(0,28rem)_1fr]">
      <div>
        {state ? (
          <ChessBoard
            board={state.board}
            orientation="white"
            selected={null}
            legalTargets={[]}
            lastMove={null}
            checkSquare={state.checkSquare}
            interactive={false}
            onSelectSquare={() => {}}
          />
        ) : (
          <div className="surface-engraved flex aspect-square items-center justify-center rounded-sm p-6 text-sm text-muted-foreground">
            Enter a valid FEN to preview the board.
          </div>
        )}
      </div>
      <div>
        <Textarea
          className="min-h-28 rounded-sm font-mono text-xs"
          value={fen}
          onChange={(e) => setFen(e.target.value)}
        />
        <Button
          className="mt-3 rounded-sm"
          onClick={run}
          disabled={!isReady || isThinking}
        >
          {isThinking ? "Analyzing…" : "Analyze position"}
        </Button>
        {error && <p className="mt-3 text-sm text-destructive">{error}</p>}
        {evaluation && (
          <div className="surface-forged mt-4 rounded-sm p-4">
            <p className="label-eyebrow">Stockfish result</p>
            <p className="mt-2 font-display text-3xl font-bold">
              {formatEvaluation(evaluation)}
            </p>
            <p className="mt-2 text-sm text-muted-foreground">
              Depth {evaluation.depth} · best move {evaluation.bestMove ?? "—"}
            </p>
            <p className="mt-1 text-xs text-muted-foreground">
              Score is reported from the side-to-move perspective.
            </p>
            <p className="mt-3 font-mono text-xs">
              {evaluation.pv.length
                ? evaluation.pv.join(" ")
                : "No principal variation returned."}
            </p>
          </div>
        )}
      </div>
    </div>
  );
}

function ChessClock() {
  const [initialMinutes, setInitialMinutes] = useState(5);
  const [white, setWhite] = useState(300);
  const [black, setBlack] = useState(300);
  const [active, setActive] = useState<"white" | "black" | null>(null);
  useEffect(() => {
    if (!active) return;
    const id = window.setInterval(() => {
      if (active === "white") setWhite((v) => Math.max(0, v - 1));
      else setBlack((v) => Math.max(0, v - 1));
    }, 1000);
    return () => window.clearInterval(id);
  }, [active]);
  const fmt = (seconds: number) =>
    `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, "0")}`;
  const reset = () => {
    const seconds = Math.max(1, initialMinutes) * 60;
    setWhite(seconds);
    setBlack(seconds);
    setActive(null);
  };
  return (
    <div>
      <div className="mb-4 max-w-xs">
        <NumberField
          label="Starting minutes"
          value={initialMinutes}
          min={1}
          onChange={setInitialMinutes}
        />
        <Button variant="outline" className="mt-2 rounded-sm" onClick={reset}>
          Reset clock
        </Button>
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <button
          type="button"
          onClick={() => setActive("black")}
          className={`surface-forged min-h-40 rounded-sm p-6 text-left ${active === "white" ? "border-primary" : ""}`}
        >
          <span className="label-eyebrow">White</span>
          <span className="mt-3 block font-mono text-5xl font-bold">
            {fmt(white)}
          </span>
          <span className="mt-3 block text-xs text-muted-foreground">
            Tap after White moves.
          </span>
        </button>
        <button
          type="button"
          onClick={() => setActive("white")}
          className={`surface-forged min-h-40 rounded-sm p-6 text-left ${active === "black" ? "border-primary" : ""}`}
        >
          <span className="label-eyebrow">Black</span>
          <span className="mt-3 block font-mono text-5xl font-bold">
            {fmt(black)}
          </span>
          <span className="mt-3 block text-xs text-muted-foreground">
            Tap after Black moves.
          </span>
        </button>
      </div>
    </div>
  );
}

function strictFenErrors(value: string): string[] {
  return validateStrictFen(value).errors;
}

function FenValidator() {
  const [value, setValue] = useState(START_FEN);
  const errors = useMemo(() => strictFenErrors(value), [value]);
  return (
    <div>
      <Textarea
        className="min-h-28 rounded-sm font-mono text-xs"
        value={value}
        onChange={(e) => setValue(e.target.value)}
        aria-label="FEN to validate"
      />
      <div
        className={`mt-4 rounded-sm border-2 p-4 ${errors.length ? "border-destructive/60" : "border-primary/50"}`}
      >
        <p className="font-display font-semibold uppercase">
          {errors.length ? "Needs attention" : "FEN structure passed"}
        </p>
        {errors.length ? (
          <ul className="mt-2 space-y-1 text-sm text-muted-foreground">
            {errors.map((error) => (
              <li key={error}>• {error}</li>
            ))}
          </ul>
        ) : (
          <p className="mt-2 text-sm text-muted-foreground">
            Six fields, eight ranks, state fields and king counts passed the
            local structural checks.
          </p>
        )}
      </div>
    </div>
  );
}

function PgnValidator() {
  const [value, setValue] = useState(SAMPLE_PGN);
  const result = useMemo(() => replayPgn(value), [value]);
  return (
    <div>
      <Textarea
        className="min-h-64 rounded-sm font-mono text-xs"
        value={value}
        onChange={(e) => setValue(e.target.value)}
        aria-label="PGN to validate"
      />
      <div
        className={`mt-4 rounded-sm border-2 p-4 ${result.error ? "border-destructive/60" : "border-primary/50"}`}
      >
        <p className="font-display font-semibold uppercase">
          {result.error ? "PGN replay failed" : "PGN replay passed"}
        </p>
        <p className="mt-2 text-sm text-muted-foreground">
          {result.error ??
            `${result.moves.length} plies replayed legally through ChessMettle's rules engine.`}
        </p>
      </div>
    </div>
  );
}

function cleanPgnText(value: string): string {
  const parsed = parsePgn(value);
  const tags = Object.entries(parsed.headers)
    .map(([key, val]) => `[${key} "${val ?? ""}"]`)
    .join("\n");
  const chunks: string[] = [];
  for (let i = 0; i < parsed.moves.length; i += 2)
    chunks.push(
      `${Math.floor(i / 2) + 1}. ${parsed.moves[i] ?? ""}${parsed.moves[i + 1] ? ` ${parsed.moves[i + 1]}` : ""}`,
    );
  return `${tags}${tags ? "\n\n" : ""}${chunks.join(" ")}`.trim();
}
function PgnCleaner() {
  const [value, setValue] = useState(`${SAMPLE_PGN} {sample comment}`);
  const cleaned = useMemo(() => cleanPgnText(value), [value]);
  return (
    <div className="grid gap-4 lg:grid-cols-2">
      <div>
        <p className="label-eyebrow mb-2">Input PGN</p>
        <Textarea
          className="min-h-72 rounded-sm font-mono text-xs"
          value={value}
          onChange={(e) => setValue(e.target.value)}
        />
      </div>
      <div>
        <p className="label-eyebrow mb-2">Clean main line</p>
        <Textarea
          className="min-h-72 rounded-sm font-mono text-xs"
          value={cleaned}
          readOnly
        />
      </div>
    </div>
  );
}

function PgnToFen() {
  const [value, setValue] = useState(SAMPLE_PGN);
  const result = useMemo(() => replayPgn(value), [value]);
  const finalFen = result.error
    ? ""
    : (result.moves.at(-1)?.afterFen ?? START_FEN);
  let state: ReturnType<typeof createInitialState> | null = null;
  try {
    state = createInitialState(finalFen);
  } catch {
    state = null;
  }
  return (
    <div className="grid gap-5 lg:grid-cols-[1fr_minmax(0,28rem)]">
      <div>
        <Textarea
          className="min-h-64 rounded-sm font-mono text-xs"
          value={value}
          onChange={(e) => setValue(e.target.value)}
        />
        <div className="surface-engraved mt-3 rounded-sm p-4">
          <p className="label-eyebrow">Final FEN</p>
          <p className="mt-2 break-all font-mono text-xs">
            {result.error ? result.error : finalFen}
          </p>
        </div>
      </div>
      {state ? (
        <ChessBoard
          board={state.board}
          orientation="white"
          selected={null}
          legalTargets={[]}
          lastMove={state.lastMove}
          checkSquare={state.checkSquare}
          interactive={false}
          onSelectSquare={() => {}}
        />
      ) : null}
    </div>
  );
}

function replayUci(value: string) {
  let state = createInitialState();
  const states = [state];
  let error = "";
  const tokens = value.trim().split(/\s+/).filter(Boolean);
  for (const token of tokens) {
    const move = uciToMove(token);
    if (!move) {
      error = `${token} is not a UCI move.`;
      break;
    }
    const next = applyGameMove(state, move);
    if (next.fen === state.fen) {
      error = `${token} is not legal in this position.`;
      break;
    }
    state = next;
    states.push(state);
  }
  return { states, error };
}
function MoveSequenceVisualizer() {
  const [value, setValue] = useState("e2e4 e7e5 g1f3 b8c6 f1c4");
  const [ply, setPly] = useState(0);
  const result = useMemo(() => replayUci(value), [value]);
  const safePly = Math.min(ply, result.states.length - 1);
  const state = result.states[safePly];
  // biome-ignore lint/correctness/useExhaustiveDependencies: changing the move sequence intentionally resets the displayed ply
  useEffect(() => {
    setPly(0);
  }, [value]);
  return (
    <div className="grid gap-5 lg:grid-cols-[1fr_minmax(0,30rem)]">
      <div>
        <Textarea
          className="min-h-28 rounded-sm font-mono text-xs"
          value={value}
          onChange={(e) => setValue(e.target.value)}
          aria-label="UCI move sequence"
        />
        <p className="mt-2 text-sm text-muted-foreground">
          Use coordinate notation such as e2e4. Illegal moves stop the replay
          rather than being silently accepted.
        </p>
        {result.error ? (
          <p className="mt-3 text-sm text-destructive">{result.error}</p>
        ) : null}
        <div className="mt-4 flex items-center gap-2">
          <Button
            variant="outline"
            disabled={safePly <= 0}
            onClick={() => setPly((n) => Math.max(0, n - 1))}
          >
            Previous
          </Button>
          <span className="font-mono text-xs">
            Ply {safePly}/{result.states.length - 1}
          </span>
          <Button
            variant="outline"
            disabled={safePly >= result.states.length - 1}
            onClick={() =>
              setPly((n) => Math.min(result.states.length - 1, n + 1))
            }
          >
            Next
          </Button>
        </div>
        <p className="mt-3 break-all font-mono text-xs text-muted-foreground">
          {state.fen}
        </p>
      </div>
      <ChessBoard
        board={state.board}
        orientation="white"
        selected={null}
        legalTargets={[]}
        lastMove={state.lastMove}
        checkSquare={state.checkSquare}
        interactive={false}
        onSelectSquare={() => {}}
      />
    </div>
  );
}

function MaterialCalculator() {
  const [fen, setFen] = useState(START_FEN);
  let parsed: ReturnType<typeof parseFen> | null = null;
  let error = "";
  try {
    parsed = parseFen(requireStrictFen(fen));
  } catch (cause) {
    error =
      cause instanceof Error ? cause.message : "Enter a legal FEN position.";
  }
  const score = { white: 0, black: 0 };
  const counts = {
    white: { p: 0, n: 0, b: 0, r: 0, q: 0, k: 0 },
    black: { p: 0, n: 0, b: 0, r: 0, q: 0, k: 0 },
  } as Record<"white" | "black", Record<string, number>>;
  if (parsed)
    for (const piece of Object.values(parsed.board)) {
      score[piece.color] += PIECE_VALUES[piece.type];
      counts[piece.color][piece.type] += 1;
    }
  return (
    <div>
      <Textarea
        className="min-h-24 rounded-sm font-mono text-xs"
        value={fen}
        onChange={(e) => setFen(e.target.value)}
      />
      {error ? (
        <p className="mt-3 text-destructive">{error}</p>
      ) : (
        <div className="mt-4 grid gap-4 sm:grid-cols-2">
          <div className="surface-engraved rounded-sm p-4">
            <p className="label-eyebrow">White</p>
            <p className="mt-2 font-display text-3xl font-bold">
              {score.white}
            </p>
            <p className="mt-2 font-mono text-xs">
              Q {counts.white.q} · R {counts.white.r} · B {counts.white.b} · N{" "}
              {counts.white.n} · P {counts.white.p}
            </p>
          </div>
          <div className="surface-engraved rounded-sm p-4">
            <p className="label-eyebrow">Black</p>
            <p className="mt-2 font-display text-3xl font-bold">
              {score.black}
            </p>
            <p className="mt-2 font-mono text-xs">
              Q {counts.black.q} · R {counts.black.r} · B {counts.black.b} · N{" "}
              {counts.black.n} · P {counts.black.p}
            </p>
          </div>
          <p className="sm:col-span-2 text-sm text-muted-foreground">
            Material difference:{" "}
            <strong>{Math.abs(score.white - score.black)}</strong> pawn units in
            favor of{" "}
            {score.white === score.black
              ? "neither side"
              : score.white > score.black
                ? "White"
                : "Black"}
            . This does not measure position quality.
          </p>
        </div>
      )}
    </div>
  );
}

function CoordinateTrainer() {
  const makeSquare = () =>
    `${"abcdefgh"[Math.floor(Math.random() * 8)]}${1 + Math.floor(Math.random() * 8)}`;
  const [target, setTarget] = useState("e4");
  const [guess, setGuess] = useState("");
  const [message, setMessage] = useState(
    "Name the target square, then check your answer.",
  );
  const check = () => {
    const ok = guess.trim().toLowerCase() === target;
    setMessage(
      ok
        ? "Correct. Take the next one."
        : `Not quite. The square was ${target}.`,
    );
  };
  const next = () => {
    setTarget(makeSquare());
    setGuess("");
    setMessage("New square ready.");
  };
  return (
    <div className="surface-forged max-w-xl rounded-sm p-6">
      <p className="label-eyebrow">Target square</p>
      <p className="mt-3 font-display text-6xl font-bold uppercase">{target}</p>
      <label className="mt-5 block" htmlFor="coordinate-guess">
        <span className="label-eyebrow">Type the coordinate</span>
        <Input
          id="coordinate-guess"
          className="mt-2 rounded-sm font-mono"
          value={guess}
          onChange={(e) => setGuess(e.target.value)}
          placeholder="e4"
          maxLength={2}
        />
      </label>
      <div className="mt-3 flex gap-2">
        <Button onClick={check}>Check</Button>
        <Button variant="outline" onClick={next}>
          Next
        </Button>
      </div>
      <p className="mt-3 text-sm text-muted-foreground" aria-live="polite">
        {message}
      </p>
    </div>
  );
}

const NOTATION_QUESTIONS = [
  {
    prompt: "What does Nf3 mean?",
    answers: ["A knight moves to f3", "A pawn moves to f3", "Check on f3"],
    correct: 0,
  },
  {
    prompt: "What does Bxe6+ mean?",
    answers: [
      "Bishop captures on e6 with check",
      "Bishop moves to e6 without capture",
      "Black promotes on e6",
    ],
    correct: 0,
  },
  {
    prompt: "What does O-O mean?",
    answers: ["Kingside castling", "Queenside castling", "A draw offer"],
    correct: 0,
  },
  {
    prompt: "What does e8=Q mean?",
    answers: [
      "A pawn promotes to a queen on e8",
      "A queen moves to e8",
      "Checkmate",
    ],
    correct: 0,
  },
];
function NotationTrainer() {
  const [index, setIndex] = useState(0);
  const [message, setMessage] = useState("Choose the best meaning.");
  const q = NOTATION_QUESTIONS[index];
  return (
    <div className="surface-forged max-w-2xl rounded-sm p-6">
      <p className="label-eyebrow">
        Notation drill {index + 1}/{NOTATION_QUESTIONS.length}
      </p>
      <h2 className="mt-2 font-display text-2xl font-bold uppercase">
        {q.prompt}
      </h2>
      <div className="mt-4 grid gap-2">
        {q.answers.map((answer, i) => (
          <Button
            key={answer}
            variant="outline"
            className="justify-start"
            onClick={() =>
              setMessage(
                i === q.correct
                  ? "Correct."
                  : "Try again: read every symbol in order.",
              )
            }
          >
            {answer}
          </Button>
        ))}
      </div>
      <div className="mt-4 flex items-center justify-between gap-3">
        <p className="text-sm text-muted-foreground" aria-live="polite">
          {message}
        </p>
        <Button
          onClick={() => {
            setIndex((index + 1) % NOTATION_QUESTIONS.length);
            setMessage("Choose the best meaning.");
          }}
        >
          Next
        </Button>
      </div>
    </div>
  );
}

function FenFeatureShell({
  title,
  children,
}: {
  title: string;
  children: (fen: string) => ReactNode;
}) {
  const [fen, setFen] = useState(START_FEN);
  let output: ReactNode;
  try {
    const normalizedFen = requireStrictFen(fen);
    output = children(normalizedFen);
  } catch (cause) {
    output = (
      <p className="text-sm text-destructive">
        {cause instanceof Error ? cause.message : "Enter a legal FEN position."}
      </p>
    );
  }
  return (
    <div className="space-y-4">
      <label className="block" htmlFor="tool-detail-fen">
        <span className="label-eyebrow">{title}</span>
        <Textarea
          id="tool-detail-fen"
          className="mt-2 min-h-24 rounded-sm font-mono text-xs"
          value={fen}
          onChange={(event) => setFen(event.target.value)}
        />
      </label>
      <div className="surface-forged rounded-sm p-5">{output}</div>
    </div>
  );
}

function PawnStructureIdentifier() {
  return (
    <FenFeatureShell title="Position FEN">
      {(fen) => {
        const report = analyzeStructuralPosition(fen);
        return (
          <div className="space-y-3 text-sm">
            <div>
              <span className="label-eyebrow">Structure family</span>
              <p className="mt-1 font-display text-2xl font-bold uppercase">
                {report.familyLabel}
              </p>
            </div>
            <p>
              <strong>Open files:</strong>{" "}
              {report.openFiles.join(", ") || "none"}
            </p>
            <p>
              <strong>White pawn islands:</strong> {report.pawnIslands.white} ·{" "}
              <strong>Black pawn islands:</strong> {report.pawnIslands.black}
            </p>
            <p>
              <strong>Isolated pawns:</strong>{" "}
              {report.isolatedPawns.white.length +
                report.isolatedPawns.black.length}
            </p>
            <p>
              <strong>Doubled pawns:</strong>{" "}
              {report.doubledPawns.white.length +
                report.doubledPawns.black.length}
            </p>
            <p>
              <strong>Passed pawns:</strong>{" "}
              {report.passedPawns.white.length +
                report.passedPawns.black.length}
            </p>
            {report.transformationSignals.length ? (
              <ul className="space-y-1 text-muted-foreground">
                {report.transformationSignals.map((item) => (
                  <li key={item}>• {item}</li>
                ))}
              </ul>
            ) : null}
          </div>
        );
      }}
    </FenFeatureShell>
  );
}

function EndgameTypeIdentifier() {
  return (
    <FenFeatureShell title="Endgame FEN">
      {(fen) => {
        const { board } = parseFen(fen);
        const pieces = Object.values(board);
        const queens = pieces.filter((p) => p.type === "q").length;
        const rooks = pieces.filter((p) => p.type === "r").length;
        const bishops = pieces.filter((p) => p.type === "b").length;
        const knights = pieces.filter((p) => p.type === "n").length;
        const pawns = pieces.filter((p) => p.type === "p").length;
        const nonKings = pieces.filter((p) => p.type !== "k").length;
        let family = "Mixed-piece ending";
        if (nonKings === pawns) family = "Pawn ending";
        else if (queens && !rooks && !bishops && !knights)
          family = "Queen ending";
        else if (rooks && !queens && !bishops && !knights)
          family = "Rook ending";
        else if (!queens && !rooks && bishops && !knights)
          family = "Bishop ending";
        else if (!queens && !rooks && knights && !bishops)
          family = "Knight ending";
        else if (!queens && !rooks && (bishops || knights))
          family = "Minor-piece ending";
        return (
          <div className="space-y-2 text-sm">
            <p className="font-display text-2xl font-bold uppercase">
              {family}
            </p>
            <p>
              Queens {queens} · Rooks {rooks} · Bishops {bishops} · Knights{" "}
              {knights} · Pawns {pawns}
            </p>
            <p className="text-muted-foreground">
              Material class helps choose study themes, but it does not
              determine whether the position is won, drawn or lost.
            </p>
          </div>
        );
      }}
    </FenFeatureShell>
  );
}

function PositionComplexityEstimator() {
  return (
    <FenFeatureShell title="Position FEN">
      {(fen) => {
        const dna = buildPositionDNA(fen);
        const score = Math.min(
          100,
          dna.forcingDensity +
            dna.openFiles.length * 4 +
            dna.passedPawns * 5 +
            dna.outposts * 3,
        );
        const label = score >= 70 ? "High" : score >= 40 ? "Moderate" : "Low";
        return (
          <div className="space-y-2 text-sm">
            <p className="label-eyebrow">Estimated complexity</p>
            <p className="font-display text-4xl font-bold">{score}/100</p>
            <p className="font-display text-xl font-bold uppercase">{label}</p>
            <p className="text-muted-foreground">
              Forcing density {dna.forcingDensity} · open files{" "}
              {dna.openFiles.length} · passed pawns {dna.passedPawns} · outposts{" "}
              {dna.outposts}. This is a transparent heuristic, not an engine
              evaluation.
            </p>
          </div>
        );
      }}
    </FenFeatureShell>
  );
}

function PositionDnaInspector() {
  return (
    <FenFeatureShell title="Position FEN">
      {(fen) => {
        const dna = buildPositionDNA(fen);
        return (
          <div className="grid gap-3 text-sm md:grid-cols-2">
            <p>
              <strong>Phase:</strong> {dna.phase}
            </p>
            <p>
              <strong>Structure:</strong> {dna.structure}
            </p>
            <p>
              <strong>White pawn files:</strong> {dna.pawnFilesWhite || "none"}
            </p>
            <p>
              <strong>Black pawn files:</strong> {dna.pawnFilesBlack || "none"}
            </p>
            <p>
              <strong>King zones:</strong> {dna.kingZones}
            </p>
            <p>
              <strong>Open files:</strong> {dna.openFiles.join(", ") || "none"}
            </p>
            <p className="md:col-span-2 break-all font-mono text-xs text-muted-foreground">
              <strong>Signature:</strong> {dna.signature}
            </p>
          </div>
        );
      }}
    </FenFeatureShell>
  );
}

function PassedPawnAnalyzer() {
  return (
    <FenFeatureShell title="Position FEN">
      {(fen) => {
        const report = analyzeStructuralPosition(fen);
        return (
          <div className="space-y-3 text-sm">
            <p>
              <strong>White passed pawns:</strong>{" "}
              {report.passedPawns.white.join(", ") || "none detected"}
            </p>
            <p>
              <strong>Black passed pawns:</strong>{" "}
              {report.passedPawns.black.join(", ") || "none detected"}
            </p>
            <p>
              <strong>White pawn islands:</strong> {report.pawnIslands.white} ·{" "}
              <strong>Black pawn islands:</strong> {report.pawnIslands.black}
            </p>
            <p className="text-muted-foreground">
              Passed-pawn detection is geometric. Concrete races, promotion
              tactics and rook activity still require calculation.
            </p>
          </div>
        );
      }}
    </FenFeatureShell>
  );
}

function toolContent(slug: string) {
  if (slug === "elo-calculator") return <EloCalculator />;
  if (slug === "rating-change-calculator") return <RatingChangeCalculator />;
  if (slug === "performance-rating") return <PerformanceRating />;
  if (slug === "pgn-viewer") return <PgnViewer />;
  if (slug === "pgn-editor") return <PgnEditor />;
  if (slug === "fen-viewer") return <FenViewer />;
  if (slug === "fen-editor") return <FenEditor />;
  if (slug === "opening-finder") return <OpeningFinder />;
  if (slug === "position-analyzer") return <PositionAnalyzer />;
  if (slug === "chess-clock") return <ChessClock />;
  if (slug === "fen-validator") return <FenValidator />;
  if (slug === "pgn-validator") return <PgnValidator />;
  if (slug === "pgn-cleaner") return <PgnCleaner />;
  if (slug === "pgn-to-fen") return <PgnToFen />;
  if (slug === "move-sequence-visualizer") return <MoveSequenceVisualizer />;
  if (slug === "material-calculator") return <MaterialCalculator />;
  if (slug === "coordinate-trainer") return <CoordinateTrainer />;
  if (slug === "pawn-structure-identifier") return <PawnStructureIdentifier />;
  if (slug === "endgame-type-identifier") return <EndgameTypeIdentifier />;
  if (slug === "position-complexity-estimator")
    return <PositionComplexityEstimator />;
  if (slug === "position-dna-inspector") return <PositionDnaInspector />;
  if (slug === "passed-pawn-analyzer") return <PassedPawnAnalyzer />;
  return <NotationTrainer />;
}

export function ToolDetailPage() {
  const { slug } = useParams({ strict: false }) as { slug: string };
  const tool = getTool(slug);
  useSeo({
    title: tool?.name ?? "Chess tool",
    description: tool?.description ?? "ChessMettle tool.",
    path: tool ? `/tools/${tool.slug}` : "/tools",
    noindex: !tool,
  });
  if (!tool)
    return (
      <PageLayout
        eyebrow="Tool bench"
        title="Tool not found"
        description="That tool is not part of the current ChessMettle bench."
        breadcrumbs={[
          { label: "Home", href: "/" },
          { label: "Tools", href: "/tools" },
          { label: "Not found" },
        ]}
      >
        <p>Return to the tools index to choose a published utility.</p>
      </PageLayout>
    );
  return (
    <PageLayout
      eyebrow="Tool bench"
      title={tool.name}
      description={tool.description}
      breadcrumbs={[
        { label: "Home", href: "/" },
        { label: "Tools", href: "/tools" },
        { label: tool.name },
      ]}
    >
      {toolContent(slug)}
      <section className="mt-8 border-t-2 border-border pt-6">
        <h2 className="font-display text-xl font-bold uppercase">
          What this tool does
        </h2>
        <p className="mt-2 text-sm leading-6 text-muted-foreground">
          {tool.summary} ChessMettle keeps these utilities intentionally
          transparent: the inputs remain visible, the method is stated, and
          nothing here is presented as an official federation service.
        </p>
      </section>
    </PageLayout>
  );
}
