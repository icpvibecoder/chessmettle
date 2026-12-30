import { PageLayout } from "@/components/layout/PageLayout";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  PHASE6_PRODUCTION_QUALIFICATION,
  corpusQualificationLabel,
} from "@/corpus";
import {
  configuredCorpusRepository,
  hashFenForCorpus,
  normalizeFenForCorpus,
} from "@/corpus/runtime-repository";
import type {
  CorpusIndexPositionResponse,
  CorpusRepositoryResult,
  CorpusRepositorySnapshot,
} from "@/corpus/runtime-storage";
import { useSeo } from "@/hooks/use-seo";
import { requireStrictFen } from "@/lib/chess/fen-validation";
import { BookOpenCheck, Loader2, Search, ShieldCheck } from "lucide-react";
import { useEffect, useMemo, useState } from "react";

const START_FEN = "rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1";

function pct(n: number, total: number) {
  return total > 0 ? Math.round((n / total) * 100) : 0;
}
function gameText(game: Record<string, unknown>) {
  const white = game.whiteRating ? `White ${game.whiteRating}` : "White";
  const black = game.blackRating ? `Black ${game.blackRating}` : "Black";
  return `${white} vs ${black}`;
}

export function ReferenceExplorerPage() {
  useSeo({
    title: "Reference game explorer",
    description:
      "Compare a chess position with verified reference-game evidence when the ChessMettle corpus is available.",
    path: "/reference",
    noindex: true,
  });
  const repository = useMemo(() => configuredCorpusRepository(), []);
  const [fen, setFen] = useState(START_FEN);
  const [snapshot, setSnapshot] =
    useState<CorpusRepositoryResult<CorpusRepositorySnapshot> | null>(null);
  const [result, setResult] =
    useState<CorpusRepositoryResult<CorpusIndexPositionResponse> | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (repository) void repository.snapshot().then(setSnapshot);
  }, [repository]);

  const run = async () => {
    if (!repository || !fen.trim()) return;
    setLoading(true);
    setError(null);
    try {
      const strictFen = requireStrictFen(fen);
      const normalizedFEN = normalizeFenForCorpus(strictFen);
      const positionHash = await hashFenForCorpus(normalizedFEN);
      setResult(await repository.position({ positionHash, limit: 12 }));
    } catch (cause) {
      setResult(null);
      setError(
        cause instanceof Error ? cause.message : "Enter a legal FEN position.",
      );
    } finally {
      setLoading(false);
    }
  };

  const verifiedGames =
    snapshot?.state === "AVAILABLE"
      ? snapshot.value.release.totalAccessibleGames
      : PHASE6_PRODUCTION_QUALIFICATION.corpus.exactAccessibleGames;

  return (
    <PageLayout
      eyebrow="Reference intelligence"
      title="Reference Game Explorer"
      description="See what players chose in the same position, how often those moves appeared, and the results that followed. Human popularity stays separate from engine evaluation."
      breadcrumbs={[
        { label: "Home", href: "/" },
        { label: "Intelligence", href: "/intelligence" },
        { label: "Reference Explorer" },
      ]}
    >
      <section className="surface-forged rounded-sm p-4 sm:p-5">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="max-w-3xl">
            <div className="flex items-center gap-2">
              <ShieldCheck className="h-5 w-5 text-primary" />
              <p className="label-eyebrow">Database status</p>
            </div>
            <h2 className="mt-2 font-display text-xl font-bold uppercase">
              {repository
                ? snapshot?.state === "AVAILABLE"
                  ? `${(verifiedGames ?? 0).toLocaleString()} verified games available`
                  : "Checking reference database"
                : "Reference games unavailable"}
            </h2>
            <p className="mt-2 text-sm leading-6 text-muted-foreground">
              {repository
                ? snapshot?.state === "AVAILABLE"
                  ? `Active release ${snapshot.value.release.releaseVersion}. Only verified accessible games are counted.`
                  : "ChessMettle will show reference results when a verified game database is available."
                : "You can still play, analyze and train normally. Reference results appear only when verified game data is available."}
            </p>
          </div>
          {!repository ? (
            <span className="rounded-sm border-2 border-border px-3 py-2 font-mono text-[0.6875rem] uppercase tracking-wider text-muted-foreground">
              {corpusQualificationLabel()}
            </span>
          ) : null}
        </div>
      </section>

      <section className="mt-5 surface-forged rounded-sm p-4 sm:p-5">
        <div className="flex items-center gap-2">
          <BookOpenCheck className="h-5 w-5 text-primary" />
          <p className="label-eyebrow">Position search</p>
        </div>
        <h2 className="mt-2 font-display text-xl font-bold uppercase">
          Paste a FEN
        </h2>
        <p className="mt-2 text-sm text-muted-foreground">
          ChessMettle looks for the exact normalized position. Results are
          evidence from played games, not a recommendation by themselves.
        </p>
        <div className="mt-4 flex flex-col gap-2 sm:flex-row">
          <Input
            value={fen}
            onChange={(e) => setFen(e.target.value)}
            aria-label="FEN position"
            className="h-11 border-2 font-mono text-xs"
          />
          <Button
            type="button"
            onClick={() => void run()}
            disabled={!repository || loading || !fen.trim()}
          >
            {loading ? <Loader2 className="animate-spin" /> : <Search />} Search
            games
          </Button>
        </div>
        {error ? (
          <p className="mt-3 text-sm text-destructive">{error}</p>
        ) : null}
      </section>

      {result?.state === "AVAILABLE"
        ? (() => {
            const h = result.value.human;
            const reps = result.value.representativeGames?.results ?? [];
            return (
              <section className="mt-5 space-y-5">
                <div className="surface-forged rounded-sm p-4 sm:p-5">
                  <p className="label-eyebrow">Exact position</p>
                  <h2 className="mt-2 font-display text-2xl font-bold uppercase">
                    {h.summary.games.toLocaleString()} matching games
                  </h2>
                  <div className="mt-4 grid gap-3 sm:grid-cols-3">
                    <div className="surface-engraved p-3">
                      <p className="label-eyebrow">White wins</p>
                      <strong className="text-xl">
                        {pct(h.summary.whiteWins, h.summary.games)}%
                      </strong>
                    </div>
                    <div className="surface-engraved p-3">
                      <p className="label-eyebrow">Draws</p>
                      <strong className="text-xl">
                        {pct(h.summary.draws, h.summary.games)}%
                      </strong>
                    </div>
                    <div className="surface-engraved p-3">
                      <p className="label-eyebrow">Black wins</p>
                      <strong className="text-xl">
                        {pct(h.summary.blackWins, h.summary.games)}%
                      </strong>
                    </div>
                  </div>
                </div>
                <div className="surface-forged rounded-sm p-4 sm:p-5">
                  <p className="label-eyebrow">Common continuations</p>
                  <div className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                    {h.candidateMoves.slice(0, 12).map((m) => (
                      <article key={m.move} className="surface-engraved p-3">
                        <h3 className="font-display text-lg font-bold">
                          {m.move}
                        </h3>
                        <p className="mt-1 text-xs text-muted-foreground">
                          {m.games.toLocaleString()} games ·{" "}
                          {Math.round(m.frequency * 100)}% of matches
                        </p>
                        <p className="mt-2 text-xs text-muted-foreground">
                          W {pct(m.whiteWins, m.games)}% · D{" "}
                          {pct(m.draws, m.games)}% · B{" "}
                          {pct(m.blackWins, m.games)}%
                        </p>
                      </article>
                    ))}
                  </div>
                </div>
                {reps.length ? (
                  <div className="surface-forged rounded-sm p-4 sm:p-5">
                    <p className="label-eyebrow">Representative games</p>
                    <div className="mt-3 grid gap-3 md:grid-cols-2">
                      {reps.slice(0, 8).map((g, i) => (
                        <article
                          key={`${g.gameHash ?? g.sourceGameId ?? i}`}
                          className="surface-engraved p-3"
                        >
                          <h3 className="font-semibold">{gameText(g)}</h3>
                          <p className="mt-1 text-xs text-muted-foreground">
                            {String(g.result ?? "Result unavailable")} ·{" "}
                            {String(
                              g.opening ?? g.ECO ?? "Opening unavailable",
                            )}{" "}
                            {g.date ? `· ${String(g.date)}` : ""}
                          </p>
                        </article>
                      ))}
                    </div>
                  </div>
                ) : null}
              </section>
            );
          })()
        : null}
      {result && result.state !== "AVAILABLE" ? (
        <section className="mt-5 rounded-sm border-2 border-border p-5">
          <h2 className="font-display text-lg font-bold uppercase">
            No verified match available
          </h2>
          <p className="mt-2 text-sm text-muted-foreground">
            Try another position or continue with local analysis. ChessMettle
            does not invent reference counts when the database has no evidence.
          </p>
        </section>
      ) : null}
    </PageLayout>
  );
}
