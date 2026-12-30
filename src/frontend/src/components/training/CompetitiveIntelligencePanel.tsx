import type { CompetitiveIntelligenceModel } from "@/lib/preparation/competitive-intelligence";
import {
  Activity,
  BrainCircuit,
  GitCompareArrows,
  ShieldCheck,
  Swords,
  Target,
} from "lucide-react";

export function CompetitiveIntelligencePanel({
  model,
}: { model: CompetitiveIntelligenceModel }) {
  const twin = model.performanceTwin;
  const divergence = model.divergenceMap[0];
  const reconstruction = model.decisionReconstructions[0];
  const sparring = model.sparringArchetypes[0];
  return (
    <section
      className="surface-forged rounded-sm p-5"
      data-ocid="training.phase35.panel"
    >
      <div className="flex items-start gap-3">
        <Swords className="mt-1 h-6 w-6 text-primary" aria-hidden="true" />
        <div>
          <p className="label-eyebrow">
            Competitive Intelligence + Adversarial Performance
          </p>
          <h2 className="mt-1 font-display text-2xl font-bold uppercase">
            Tournament performance twin
          </h2>
          <p className="mt-2 max-w-4xl text-sm text-muted-foreground">
            {model.summary}
          </p>
        </div>
      </div>

      <div className="mt-5 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <div className="surface-engraved rounded-sm p-4">
          <Activity className="h-4 w-4 text-primary" aria-hidden="true" />
          <p className="mt-2 label-eyebrow">Training vs competition</p>
          <p className="mt-1 font-semibold">
            {twin.trainingStrength} / {twin.competitiveStrength}
          </p>
          <p className="mt-1 text-xs text-muted-foreground">
            Performance gap {twin.performanceGap >= 0 ? "+" : ""}
            {twin.performanceGap} · {twin.evidence} reviewed games
          </p>
        </div>
        <div className="surface-engraved rounded-sm p-4">
          <ShieldCheck className="h-4 w-4 text-primary" aria-hidden="true" />
          <p className="mt-2 label-eyebrow">Pressure stability</p>
          <p className="mt-1 font-semibold">{twin.pressureStability}/100</p>
          <p className="mt-1 text-xs text-muted-foreground">
            Weakest context: {twin.weakestCompetitiveContext}
          </p>
        </div>
        <div className="surface-engraved rounded-sm p-4">
          <Target className="h-4 w-4 text-primary" aria-hidden="true" />
          <p className="mt-2 label-eyebrow">Human-engine divergence</p>
          <p className="mt-1 font-semibold">
            {divergence?.label ?? "Collecting evidence"}
          </p>
          <p className="mt-1 text-xs text-muted-foreground">
            {divergence
              ? `Divergence ${divergence.divergenceScore}/100 · ${divergence.averageLossCp}cp average loss`
              : "No recurring divergence family yet."}
          </p>
        </div>
        <div className="surface-engraved rounded-sm p-4">
          <BrainCircuit className="h-4 w-4 text-primary" aria-hidden="true" />
          <p className="mt-2 label-eyebrow">Competitive transfer</p>
          <p className="mt-1 font-semibold uppercase">
            {model.transferVerification.verdict}
          </p>
          <p className="mt-1 text-xs text-muted-foreground">
            Training {model.transferVerification.trainingSignal} · game{" "}
            {model.transferVerification.gameSignal} · gap{" "}
            {model.transferVerification.transferGap}
          </p>
        </div>
      </div>

      <div className="mt-6 grid gap-4 xl:grid-cols-2">
        <div className="surface-engraved rounded-sm p-4">
          <div className="flex items-center gap-2">
            <GitCompareArrows
              className="h-4 w-4 text-primary"
              aria-hidden="true"
            />
            <p className="label-eyebrow">Decision process reconstruction</p>
          </div>
          {reconstruction ? (
            <div className="mt-3 space-y-2 text-sm">
              <p>
                <span className="font-semibold">Candidate failure:</span>{" "}
                {reconstruction.likelyCandidateFailure}
              </p>
              <p>
                <span className="font-semibold">Evaluation shortcut:</span>{" "}
                {reconstruction.likelyEvaluationShortcut}
              </p>
              <p>
                <span className="font-semibold">Omitted question:</span>{" "}
                {reconstruction.omittedQuestion}
              </p>
              <p className="text-xs text-muted-foreground">
                Correction: {reconstruction.correctionProtocol}
              </p>
            </div>
          ) : (
            <p className="mt-3 text-sm text-muted-foreground">
              No repeated error genome is strong enough for reconstruction yet.
            </p>
          )}
        </div>

        <div className="surface-engraved rounded-sm p-4">
          <div className="flex items-center gap-2">
            <Swords className="h-4 w-4 text-primary" aria-hidden="true" />
            <p className="label-eyebrow">Adaptive sparring personality</p>
          </div>
          {sparring ? (
            <div className="mt-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="font-semibold">{sparring.label}</p>
                <span className="font-mono text-xs">
                  priority {sparring.priority}
                </span>
              </div>
              <p className="mt-1 text-sm">{sparring.behavior}</p>
              <p className="mt-2 text-xs text-muted-foreground">
                Pressure target: {sparring.pressureTarget}. {sparring.reason}
              </p>
            </div>
          ) : null}
        </div>
      </div>

      {model.curriculumAdversary ? (
        <div className="mt-6 rounded-sm border border-border p-4">
          <p className="label-eyebrow">Curriculum adversary</p>
          <p className="mt-2 font-semibold">
            Champion: {model.curriculumAdversary.champion}
          </p>
          <p className="mt-1 text-sm text-muted-foreground">
            Challenge: {model.curriculumAdversary.challenge}
          </p>
          <p className="mt-2 text-xs">
            Competing explanation:{" "}
            {model.curriculumAdversary.competingExplanation}
          </p>
          <p className="mt-1 text-xs">
            Decisive test: {model.curriculumAdversary.decisiveTest}
          </p>
          <p className="mt-1 text-xs">
            Promotion rule: {model.curriculumAdversary.promotionRule}
          </p>
        </div>
      ) : null}
    </section>
  );
}
