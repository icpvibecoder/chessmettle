import { Button } from "@/components/ui/button";
import {
  configuredCorpusRepository,
  hashFenForCorpus,
  normalizeFenForCorpus,
} from "@/corpus/runtime-repository";
import type {
  CorpusIndexPositionResponse,
  CorpusRepositoryResult,
} from "@/corpus/runtime-storage";
import { requireStrictFen } from "@/lib/chess/fen-validation";
import { Link } from "@tanstack/react-router";
import { BookOpenCheck, Loader2, Search } from "lucide-react";
import { useMemo, useState } from "react";

function percent(value: number, total: number): string {
  return total > 0 ? `${Math.round((value / total) * 100)}%` : "0%";
}

export function ReferencePositionPanel({ fen }: { fen: string }) {
  const repository = useMemo(() => configuredCorpusRepository(), []);
  const [result, setResult] =
    useState<CorpusRepositoryResult<CorpusIndexPositionResponse> | null>(null);
  const [loading, setLoading] = useState(false);

  const search = async () => {
    if (!repository) return;
    setLoading(true);
    try {
      const normalizedFEN = normalizeFenForCorpus(requireStrictFen(fen));
      const positionHash = await hashFenForCorpus(normalizedFEN);
      setResult(await repository.position({ positionHash, limit: 8 }));
    } finally {
      setLoading(false);
    }
  };

  return (
    <section
      className="surface-engraved rounded-sm p-4"
      data-ocid="analysis.reference.panel"
    >
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="max-w-2xl">
          <div className="flex items-center gap-2">
            <BookOpenCheck className="h-5 w-5 text-primary" />
            <p className="label-eyebrow">Reference games</p>
          </div>
          <h3 className="mt-1 font-display text-lg font-bold uppercase">
            See how this position has been played
          </h3>
          <p className="mt-2 text-sm leading-6 text-muted-foreground">
            Compare common human choices and results without mixing popularity
            with engine strength.
          </p>
        </div>
        {repository ? (
          <Button
            type="button"
            size="sm"
            variant="outline"
            onClick={() => void search()}
            disabled={loading}
          >
            {loading ? <Loader2 className="animate-spin" /> : <Search />} Find
            matches
          </Button>
        ) : null}
      </div>

      {!repository ? (
        <div className="mt-4 rounded-sm border border-border p-3 text-sm text-muted-foreground">
          Reference games are not available yet. Local analysis and training
          still work normally.
        </div>
      ) : null}

      {result?.state === "AVAILABLE"
        ? (() => {
            const human = result.value.human;
            return (
              <div className="mt-4 space-y-4">
                <div className="grid gap-2 sm:grid-cols-4">
                  <div className="rounded-sm border border-border p-3">
                    <p className="label-eyebrow">Games</p>
                    <strong className="mt-1 block text-lg">
                      {human.summary.games.toLocaleString()}
                    </strong>
                  </div>
                  <div className="rounded-sm border border-border p-3">
                    <p className="label-eyebrow">White wins</p>
                    <strong className="mt-1 block text-lg">
                      {percent(human.summary.whiteWins, human.summary.games)}
                    </strong>
                  </div>
                  <div className="rounded-sm border border-border p-3">
                    <p className="label-eyebrow">Draws</p>
                    <strong className="mt-1 block text-lg">
                      {percent(human.summary.draws, human.summary.games)}
                    </strong>
                  </div>
                  <div className="rounded-sm border border-border p-3">
                    <p className="label-eyebrow">Black wins</p>
                    <strong className="mt-1 block text-lg">
                      {percent(human.summary.blackWins, human.summary.games)}
                    </strong>
                  </div>
                </div>
                <div>
                  <p className="label-eyebrow">Most common continuations</p>
                  <div className="mt-2 grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
                    {human.candidateMoves.slice(0, 8).map((move) => (
                      <div
                        key={move.move}
                        className="rounded-sm border border-border p-3"
                      >
                        <strong>{move.move}</strong>
                        <p className="mt-1 text-xs text-muted-foreground">
                          {move.games.toLocaleString()} games ·{" "}
                          {Math.round(move.frequency * 100)}%
                        </p>
                      </div>
                    ))}
                  </div>
                </div>
                <Link
                  to="/reference"
                  className="inline-flex font-mono text-xs font-semibold uppercase tracking-wider text-primary"
                >
                  Open Reference Explorer →
                </Link>
              </div>
            );
          })()
        : null}

      {result && result.state !== "AVAILABLE" ? (
        <div className="mt-4 rounded-sm border border-border p-3 text-sm text-muted-foreground">
          No verified reference evidence is available for this position right
          now.
        </div>
      ) : null}
    </section>
  );
}
