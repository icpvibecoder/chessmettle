import type { MetaCoachOmegaModel } from "@/lib/training/meta-coach-omega";
import {
  Activity,
  BrainCircuit,
  GitCompareArrows,
  RotateCcw,
  ShieldAlert,
  Sparkles,
  Target,
  TestTube2,
} from "lucide-react";

export function MetaCoachOmegaPanel({ model }: { model: MetaCoachOmegaModel }) {
  const twin = model.digitalTwin.skills[0];
  const drift =
    model.drift.find((item) => item.state !== "stable") ?? model.drift[0];
  const topDose = model.dosage[0];
  return (
    <section
      className="surface-forged rounded-sm p-5"
      data-ocid="training.meta-coach-omega.panel"
    >
      <div className="flex items-start gap-3">
        <Sparkles className="mt-1 h-6 w-6 text-primary" />
        <div>
          <p className="label-eyebrow">Omega</p>
          <h2 className="mt-1 font-display text-2xl font-bold uppercase">
            Learning policy laboratory
          </h2>
          <p className="mt-2 max-w-4xl text-sm text-muted-foreground">
            {model.summary}
          </p>
        </div>
      </div>

      <div className="mt-5 grid gap-3 md:grid-cols-2 xl:grid-cols-4">
        <div className="surface-engraved rounded-sm p-4">
          <BrainCircuit className="h-4 w-4 text-primary" />
          <p className="mt-2 label-eyebrow">Digital twin</p>
          <p className="mt-1 font-semibold">
            {twin?.label ?? "Collecting evidence"}
          </p>
          <p className="mt-1 text-xs text-muted-foreground">
            {twin
              ? `Ability ${twin.latentAbility} · floor ${twin.floor} · ceiling ${twin.ceiling} · robustness ${twin.robustness}`
              : "No personal model is asserted without evidence."}
          </p>
        </div>
        <div className="surface-engraved rounded-sm p-4">
          <GitCompareArrows className="h-4 w-4 text-primary" />
          <p className="mt-2 label-eyebrow">Champion / challenger</p>
          <p className="mt-1 font-semibold">
            {model.champion?.title ?? "No champion yet"}
          </p>
          <p className="mt-1 text-xs text-muted-foreground">
            {model.champion
              ? `Robust ${model.champion.score} · regret ${model.champion.regret}${model.challenger ? ` · challenger ${model.challenger.score}` : ""}`
              : "Policy promotion waits for evidence."}
          </p>
        </div>
        <div className="surface-engraved rounded-sm p-4">
          <Activity className="h-4 w-4 text-primary" />
          <p className="mt-2 label-eyebrow">Exploration / drift</p>
          <p className="mt-1 font-semibold">
            {model.explorationRate}% exploration
          </p>
          <p className="mt-1 text-xs text-muted-foreground">
            {drift
              ? `${drift.label}: ${drift.state} (${drift.magnitude})`
              : "No drift signal yet."}
          </p>
        </div>
        <div className="surface-engraved rounded-sm p-4">
          <ShieldAlert className="h-4 w-4 text-primary" />
          <p className="mt-2 label-eyebrow">Safe mode</p>
          <p className="mt-1 font-semibold uppercase">{model.safeMode.state}</p>
          <p className="mt-1 text-xs text-muted-foreground">
            {model.safeMode.reason}
          </p>
        </div>
      </div>

      <div className="mt-6 grid gap-4 xl:grid-cols-2">
        <div className="surface-engraved rounded-sm p-4">
          <div className="flex items-center gap-2">
            <GitCompareArrows className="h-4 w-4 text-primary" />
            <p className="label-eyebrow">Shadow curricula · offline replay</p>
          </div>
          <div className="mt-3 space-y-3">
            {model.shadowCurricula.slice(0, 4).map((shadow) => (
              <div
                key={shadow.id}
                className="border-l-2 border-primary/40 pl-3"
              >
                <div className="flex items-center justify-between gap-3">
                  <p className="font-semibold">{shadow.title}</p>
                  <span className="font-mono text-xs">
                    robust {shadow.robustScore}
                  </span>
                </div>
                <p className="mt-1 text-xs text-muted-foreground">
                  Replay {shadow.replayScore} · worst {shadow.worstCase} · best{" "}
                  {shadow.bestCase} · regret {shadow.expectedRegret}
                </p>
                <p className="mt-1 text-xs">
                  {shadow.dominated
                    ? "Pareto-dominated: keep as evidence, do not promote."
                    : "Pareto frontier candidate."}
                </p>
              </div>
            ))}
          </div>
        </div>

        <div className="surface-engraved rounded-sm p-4">
          <div className="flex items-center gap-2">
            <TestTube2 className="h-4 w-4 text-primary" />
            <p className="label-eyebrow">
              Falsification · competing explanations
            </p>
          </div>
          <div className="mt-3 space-y-3">
            {model.falsification.slice(0, 4).map((test) => (
              <div key={test.hypothesisId}>
                <div className="flex items-center justify-between gap-3">
                  <p className="font-semibold">{test.claim}</p>
                  <span className="font-mono text-xs">{test.status}</span>
                </div>
                <p className="mt-1 text-xs text-muted-foreground">
                  Alternative: {test.alternative}
                </p>
                <p className="mt-1 text-xs">
                  Would change the diagnosis: {test.decisiveEvidence}
                </p>
              </div>
            ))}
          </div>
        </div>
      </div>

      <div className="mt-6 grid gap-4 xl:grid-cols-3">
        <div className="surface-engraved rounded-sm p-4">
          <Target className="h-4 w-4 text-primary" />
          <p className="mt-2 label-eyebrow">Minimum effective dose</p>
          <p className="mt-1 font-semibold">
            {topDose?.label ?? "Evidence first"}
          </p>
          <p className="mt-1 text-xs text-muted-foreground">
            {topDose
              ? `${topDose.minimumEffectiveMinutes}–${topDose.maximumUsefulMinutes} min · marginal return ${topDose.marginalReturn}`
              : "No dose escalation without a measurable target."}
          </p>
          <p className="mt-2 text-xs">{topDose?.stopRule}</p>
        </div>
        <div className="surface-engraved rounded-sm p-4">
          <RotateCcw className="h-4 w-4 text-primary" />
          <p className="mt-2 label-eyebrow">Prediction-error ledger</p>
          <div className="mt-2 space-y-2">
            {model.predictionErrors.slice(0, 3).map((entry) => (
              <div key={entry.id}>
                <p className="text-sm font-semibold capitalize">
                  {entry.skillId} · predicted {entry.predicted}
                  {entry.observed === null
                    ? ""
                    : ` / observed ${entry.observed}`}
                </p>
                <p className="text-xs text-muted-foreground">
                  {entry.correction}
                </p>
              </div>
            ))}
          </div>
        </div>
        <div className="surface-engraved rounded-sm p-4">
          <ShieldAlert className="h-4 w-4 text-primary" />
          <p className="mt-2 label-eyebrow">Self-correction</p>
          <div className="mt-2 space-y-2">
            {model.selfCorrections.slice(0, 4).map((text) => (
              <p key={text} className="text-xs text-muted-foreground">
                • {text}
              </p>
            ))}
          </div>
        </div>
      </div>

      <div className="mt-6 rounded-sm border border-border p-4">
        <p className="label-eyebrow">Transparent recommendation</p>
        <p className="mt-2 font-semibold">{model.transparency.what}</p>
        <p className="mt-1 text-sm text-muted-foreground">
          Why: {model.transparency.why}
        </p>
        <p className="mt-2 text-xs">
          Alternatives: {model.transparency.alternatives.join(" · ")}
        </p>
        <p className="mt-1 text-xs">
          Confidence: {model.transparency.confidence}.{" "}
          {model.transparency.whatChangesDecision}
        </p>
      </div>

      <div className="mt-6 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {model.masterActions.map((action) => (
          <div key={action.id} className="surface-engraved rounded-sm p-3">
            <p className="font-semibold">{action.label}</p>
            <p className="mt-1 text-xs text-muted-foreground">
              {action.detail}
            </p>
          </div>
        ))}
      </div>
    </section>
  );
}
