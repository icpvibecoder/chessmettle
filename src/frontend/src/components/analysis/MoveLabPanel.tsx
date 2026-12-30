import { Button } from "@/components/ui/button";
import {
  type MoveLabResult,
  analyzeProposedMove,
  legalMoveOptions,
} from "@/lib/chess/move-lab";
import { FlaskConical, Loader2, ShieldQuestion } from "lucide-react";
import { useEffect, useMemo, useState } from "react";

export function MoveLabPanel({ fen }: { fen: string }) {
  const moves = useMemo(() => {
    try {
      return legalMoveOptions(fen);
    } catch {
      return [];
    }
  }, [fen]);
  const [selected, setSelected] = useState("");
  const [result, setResult] = useState<MoveLabResult | null>(null);
  const [running, setRunning] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    void fen;
    setSelected("");
    setResult(null);
    setError(null);
  }, [fen]);

  const run = async () => {
    if (!selected) return;
    setRunning(true);
    setError(null);
    try {
      setResult(await analyzeProposedMove(fen, selected));
    } catch (cause) {
      setError(
        cause instanceof Error ? cause.message : "Move comparison failed.",
      );
    } finally {
      setRunning(false);
    }
  };

  return (
    <section
      className="surface-forged rounded-sm p-4"
      data-ocid="analysis.move_lab.panel"
    >
      <div className="flex items-start gap-3">
        <FlaskConical
          className="mt-0.5 h-5 w-5 text-primary"
          aria-hidden="true"
        />
        <div>
          <p className="label-eyebrow">Why Not? Move Lab</p>
          <h3 className="mt-1 font-display text-xl font-bold uppercase">
            Challenge the engine recommendation
          </h3>
          <p className="mt-2 text-sm text-muted-foreground">
            Pick any legal move. ChessMettle compares it against independently
            verified local Stockfish analysis and shows the first concrete reply
            plus structural consequences.
          </p>
        </div>
      </div>

      <div className="mt-4 flex flex-col gap-3 sm:flex-row">
        <select
          value={selected}
          onChange={(event) => setSelected(event.target.value)}
          className="min-h-10 flex-1 rounded-sm border-2 border-border bg-background px-3 font-mono text-sm"
          aria-label="Move to test"
        >
          <option value="">Choose a legal move</option>
          {moves.map((move) => (
            <option key={move.uci} value={move.uci}>
              {move.san} · {move.uci}
            </option>
          ))}
        </select>
        <Button type="button" onClick={run} disabled={!selected || running}>
          {running ? (
            <Loader2 className="mr-2 h-4 w-4 animate-spin" />
          ) : (
            <ShieldQuestion className="mr-2 h-4 w-4" />
          )}
          Test move
        </Button>
      </div>

      {error ? <p className="mt-3 text-sm text-destructive">{error}</p> : null}

      {result ? (
        <div className="mt-4 grid gap-3 lg:grid-cols-2">
          <div className="surface-engraved rounded-sm p-4">
            <p className="label-eyebrow">Verdict</p>
            <p className="mt-1 font-display text-2xl font-bold uppercase">
              {result.verdict}
            </p>
            <div className="mt-3 space-y-1 font-mono text-xs text-muted-foreground">
              <p>Your move: {result.move.san}</p>
              <p>
                Engine best:{" "}
                {result.bestMoveSan ?? result.bestMove ?? "unavailable"}
              </p>
              <p>
                Estimated loss:{" "}
                {result.estimatedLossCp == null
                  ? "unscored"
                  : `${result.estimatedLossCp}cp`}
              </p>
            </div>
            {result.refutation.length ? (
              <p className="mt-3 break-words text-xs text-muted-foreground">
                Reply line: {result.refutation.join(" ")}
              </p>
            ) : null}
          </div>
          <div className="surface-engraved rounded-sm p-4">
            <p className="label-eyebrow">Structural consequences</p>
            <p className="mt-1 font-semibold">
              {result.beforeStructure.familyLabel} →{" "}
              {result.afterStructure.familyLabel}
            </p>
            {result.structuralChanges.length ? (
              <ul className="mt-3 space-y-1 text-sm text-muted-foreground">
                {result.structuralChanges.map((change) => (
                  <li key={change}>• {change}</li>
                ))}
              </ul>
            ) : (
              <p className="mt-3 text-sm text-muted-foreground">
                No large deterministic structural change detected.
              </p>
            )}
          </div>
        </div>
      ) : null}
    </section>
  );
}
