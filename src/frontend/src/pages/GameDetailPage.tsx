import { ChessBoard } from "@/components/chess/ChessBoard";
import { PageLayout } from "@/components/layout/PageLayout";
import { ContentAdSlot } from "@/components/monetization/ContentAdSlot";
import { Button } from "@/components/ui/button";
import { getInstructiveGame } from "@/data/instructive-games";
import { useSeo } from "@/hooks/use-seo";
import { replayPgn } from "@/lib/chess/analysis";
import { createInitialState } from "@/lib/chess/game-controller";
import {
  articleNode,
  breadcrumbNode,
  webPageNode,
} from "@/lib/structured-data";
import { Link, useParams } from "@tanstack/react-router";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { useMemo, useState } from "react";

export function GameDetailPage() {
  const { slug } = useParams({ strict: false }) as { slug: string };
  const game = getInstructiveGame(slug);
  const replay = useMemo(() => (game ? replayPgn(game.pgn) : null), [game]);
  const [ply, setPly] = useState(0);
  const startFen = replay?.moves[0]?.beforeFen;
  const fen = ply === 0 ? startFen : replay?.moves[ply - 1]?.afterFen;
  const state = fen ? createInitialState(fen) : createInitialState();

  useSeo(
    {
      title: game?.title ?? "Chess game study",
      description: game?.description ?? "ChessMettle instructive game study.",
      path: game ? `/games/${game.slug}` : "/games",
      noindex: !game,
      type: "article",
    },
    game
      ? [
          webPageNode({
            path: `/games/${game.slug}`,
            name: game.title,
            description: game.description,
          }),
          articleNode({
            path: `/games/${game.slug}`,
            headline: game.title,
            description: game.description,
          }),
          breadcrumbNode([
            { label: "Home", href: "/" },
            { label: "Games", href: "/games" },
            { label: game.title, href: `/games/${game.slug}` },
          ]),
        ]
      : [],
  );

  if (!game) {
    return (
      <PageLayout
        eyebrow="Game archive"
        title="Study not found"
        description="That study is not in the published ChessMettle archive."
        breadcrumbs={[
          { label: "Home", href: "/" },
          { label: "Games", href: "/games" },
          { label: "Not found" },
        ]}
      >
        <Link to="/games" className="text-primary underline">
          Return to Games
        </Link>
      </PageLayout>
    );
  }

  return (
    <PageLayout
      eyebrow={game.kind === "pattern" ? "Tactical pattern" : "Model game"}
      title={game.title}
      description={game.description}
      breadcrumbs={[
        { label: "Home", href: "/" },
        { label: "Games", href: "/games" },
        { label: game.title },
      ]}
      width="wide"
    >
      <div className="grid gap-6 lg:grid-cols-[minmax(0,32rem)_1fr]">
        <div>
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
          <div className="surface-forged mt-3 flex items-center justify-between gap-3 rounded-sm p-3">
            <Button
              size="sm"
              variant="outline"
              disabled={ply <= 0}
              onClick={() => setPly((value) => Math.max(0, value - 1))}
            >
              <ChevronLeft className="h-4 w-4" />
              Prev
            </Button>
            <span className="font-mono text-xs uppercase">
              Ply {ply} / {replay?.moves.length ?? 0}
            </span>
            <Button
              size="sm"
              variant="outline"
              disabled={ply >= (replay?.moves.length ?? 0)}
              onClick={() =>
                setPly((value) =>
                  Math.min(replay?.moves.length ?? 0, value + 1),
                )
              }
            >
              Next
              <ChevronRight className="h-4 w-4" />
            </Button>
          </div>
        </div>
        <div>
          <div className="surface-engraved rounded-sm p-4">
            <p className="label-eyebrow">Study record</p>
            <p className="mt-2 text-sm">
              Opening: <strong>{game.opening}</strong>
            </p>
            <p className="mt-1 text-sm">
              Type:{" "}
              <strong>
                {game.kind === "pattern"
                  ? "Pattern study"
                  : "Model development game"}
              </strong>
            </p>
            <p className="mt-3 text-xs leading-5 text-muted-foreground">
              ChessMettle model studies use original commentary and short legal
              sequences. They are learning examples, not copied tournament
              annotations.
            </p>
          </div>
          <div className="mt-5 space-y-5">
            {game.lessons.map((lesson) => (
              <section key={lesson.heading}>
                <h2 className="font-display text-xl font-bold uppercase">
                  {lesson.heading}
                </h2>
                <p className="mt-2 text-sm leading-6 text-muted-foreground">
                  {lesson.body}
                </p>
              </section>
            ))}
          </div>
          <div className="mt-6 flex flex-wrap gap-3">
            {game.related.map((item) => (
              <Link
                key={item.href}
                to={item.href}
                className="rounded-sm border-2 border-border px-3 py-2 font-mono text-xs uppercase tracking-wider hover:border-primary"
              >
                {item.label}
              </Link>
            ))}
          </div>
        </div>
      </div>
      <ContentAdSlot placement="summary" />
    </PageLayout>
  );
}
