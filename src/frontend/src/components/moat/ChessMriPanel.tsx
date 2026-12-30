import type { ChessMRI } from "@/lib/player/chess-mri";
import type { UniversalEvidenceGraph } from "@/lib/player/universal-evidence-graph";
import { Activity, Network, TrendingUp } from "lucide-react";

export function ChessMriPanel({
  mri,
  graph,
}: { mri: ChessMRI; graph: UniversalEvidenceGraph }) {
  return (
    <section
      className="surface-forged rounded-sm p-5"
      data-ocid="moat.chess-mri.panel"
    >
      <div className="flex items-start gap-3">
        <Activity className="mt-1 h-5 w-5 text-primary" aria-hidden="true" />
        <div className="min-w-0 flex-1">
          <p className="label-eyebrow">
            Phases 23 + 25 · Evidence Graph / Chess MRI
          </p>
          <h2 className="mt-1 font-display text-2xl font-bold uppercase">
            Why are you not stronger yet?
          </h2>
          <p className="mt-2 text-sm text-muted-foreground">{mri.summary}</p>
        </div>
      </div>

      <div className="mt-4 grid gap-3 lg:grid-cols-3">
        {mri.findings.slice(0, 3).map((finding, index) => (
          <div key={finding.id} className="surface-engraved rounded-sm p-4">
            <div className="flex items-center justify-between gap-3">
              <p className="label-eyebrow">#{index + 1} training return</p>
              <span className="font-mono text-xs">{finding.confidence}</span>
            </div>
            <h3 className="mt-2 font-display text-lg font-bold uppercase">
              {finding.title}
            </h3>
            <div className="mt-3 grid grid-cols-3 gap-2 text-center">
              <div>
                <p className="font-display text-xl font-bold">
                  {finding.score}
                </p>
                <p className="text-[10px] uppercase text-muted-foreground">
                  skill
                </p>
              </div>
              <div>
                <p className="font-display text-xl font-bold">
                  {finding.evidence}
                </p>
                <p className="text-[10px] uppercase text-muted-foreground">
                  evidence
                </p>
              </div>
              <div>
                <p className="font-display text-xl font-bold">
                  {finding.expectedReturn}
                </p>
                <p className="text-[10px] uppercase text-muted-foreground">
                  return
                </p>
              </div>
            </div>
            <p className="mt-3 text-xs text-muted-foreground">
              {finding.explanation}
            </p>
          </div>
        ))}
      </div>

      <div className="mt-4 grid gap-3 lg:grid-cols-2">
        <div className="surface-engraved rounded-sm p-4">
          <div className="flex items-center gap-2">
            <Network className="h-4 w-4 text-primary" />
            <p className="label-eyebrow">Universal evidence graph</p>
          </div>
          <p className="mt-2 text-sm">{graph.summary}</p>
          <div className="mt-3 space-y-2">
            {graph.trails.slice(0, 5).map((trail) => (
              <div
                key={trail.id}
                className="flex items-center justify-between gap-3 border-t border-border/60 pt-2 text-sm"
              >
                <span>{trail.title}</span>
                <span className="font-mono text-xs text-muted-foreground">
                  {trail.evidence} · {trail.trend}
                </span>
              </div>
            ))}
          </div>
        </div>
        <div className="surface-engraved rounded-sm p-4">
          <div className="flex items-center gap-2">
            <TrendingUp className="h-4 w-4 text-primary" />
            <p className="label-eyebrow">Proof of improvement</p>
          </div>
          <p className="mt-2 text-xs text-muted-foreground">
            ChessMettle compares earlier and recent local training outcomes
            instead of treating activity as learning.
          </p>
          <div className="mt-3 space-y-2">
            {mri.effects.length ? (
              mri.effects.slice(0, 6).map((effect) => (
                <div
                  key={effect.id}
                  className="grid grid-cols-[1fr_auto] gap-3 border-t border-border/60 pt-2 text-sm"
                >
                  <span className="truncate">{effect.label}</span>
                  <span className="font-mono text-xs">
                    {effect.change === null
                      ? "need data"
                      : `${effect.change >= 0 ? "+" : ""}${effect.change}%`}{" "}
                    · {effect.verdict}
                  </span>
                </div>
              ))
            ) : (
              <p className="mt-3 text-sm text-muted-foreground">
                Complete repeated drills to establish before/after evidence.
              </p>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
