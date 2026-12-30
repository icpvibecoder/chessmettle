import type { PracticalChessLab } from "@/lib/training/practical-chess-lab";
import { Clock3, ShieldCheck } from "lucide-react";

export function PracticalChessLabPanel({ lab }: { lab: PracticalChessLab }) {
  return (
    <section
      className="surface-forged rounded-sm p-5"
      data-ocid="moat.practical-lab.panel"
    >
      <p className="label-eyebrow">Practical Chess Lab</p>
      <h2 className="mt-1 font-display text-2xl font-bold uppercase">
        How your games actually go wrong
      </h2>
      <div className="mt-4 grid gap-3 lg:grid-cols-3">
        <div className="surface-engraved rounded-sm p-4">
          <div className="flex items-center gap-2">
            <Clock3 className="h-4 w-4 text-primary" />
            <p className="label-eyebrow">Time allocation</p>
          </div>
          <p className="mt-2 font-display text-xl font-bold uppercase">
            {lab.time.signal.replaceAll("-", " ")}
          </p>
          <p className="mt-2 text-xs text-muted-foreground">
            {lab.time.explanation}
          </p>
          {lab.time.allocationRatio !== null ? (
            <p className="mt-2 font-mono text-xs">
              critical / ordinary = {lab.time.allocationRatio}×
            </p>
          ) : null}
        </div>
        <div className="surface-engraved rounded-sm p-4">
          <div className="flex items-center gap-2">
            <ShieldCheck className="h-4 w-4 text-primary" />
            <p className="label-eyebrow">Game archetypes</p>
          </div>
          <div className="mt-2 space-y-2">
            {lab.archetypeCounts.slice(0, 5).map((item) => (
              <div key={item.label} className="flex justify-between text-sm">
                <span>{item.label}</span>
                <span className="font-mono text-xs">{item.count}</span>
              </div>
            ))}
          </div>
        </div>
        <div className="surface-engraved rounded-sm p-4">
          <p className="label-eyebrow">Recent-session report</p>
          {lab.report ? (
            <>
              <p className="mt-2 text-sm">
                {lab.report.games} reviewed games ·{" "}
                {lab.report.averageReviewScore}/100 average review score.
              </p>
              <p className="mt-2 text-xs text-muted-foreground">
                Strongest: {lab.report.strongestPhase} · Weakest:{" "}
                {lab.report.weakestPhase}
              </p>
              <p className="mt-2 text-xs text-muted-foreground">
                Repeated issue: {lab.report.repeatedIssue}
              </p>
              <p className="mt-3 text-sm font-medium">
                {lab.report.recommendation}
              </p>
            </>
          ) : (
            <p className="mt-2 text-sm text-muted-foreground">
              Review at least two games to generate a session report.
            </p>
          )}
        </div>
      </div>
    </section>
  );
}
