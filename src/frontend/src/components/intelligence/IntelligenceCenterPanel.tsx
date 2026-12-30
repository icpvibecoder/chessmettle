import { ResponsiveDisclosure } from "@/components/layout/ResponsiveDisclosure";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import type { IntegratedChessDigitalTwin } from "@/lib/intelligence/chess-digital-twin";
import type { ChessWorldModel } from "@/lib/intelligence/chess-world-model";
import type { IntelligenceOSModel } from "@/lib/intelligence/intelligence-os";
import type { PlayerRepresentationSnapshot } from "@/lib/player/player-representation-model";
import {
  type CompetitiveIntelligenceModel,
  buildOpponentDNA,
} from "@/lib/preparation/competitive-intelligence";
import {
  buildCompetitionPreparationPlan,
  buildOpponentProfile,
  buildSyntheticOpponentProfile,
  selectSyntheticOpponentChoice,
} from "@/lib/preparation/competitive-simulation";
import {
  type TournamentPrepReport,
  buildTournamentPrep,
} from "@/lib/preparation/tournament-prep";
import type { RepertoireEntry } from "@/lib/repertoire/repertoire";
import {
  type AutonomousTrainingLab,
  type ExperimentContext,
  completeTrainingExperiment,
  recordTrainingObservation,
  startTrainingExperiment,
} from "@/lib/training/autonomous-training-lab";
import type { RetentionItem } from "@/lib/training/retention-engine";
import {
  BrainCircuit,
  ChartNoAxesCombined,
  FlaskConical,
  Map as MapIcon,
  Microscope,
  ShieldCheck,
  Sparkles,
  Swords,
  Target,
  Waypoints,
} from "lucide-react";
import { useMemo, useState } from "react";

function confidenceLabel(value: string) {
  return value.replace(/-/g, " ");
}

function ObservationButtons({
  experimentId,
  context,
  onChanged,
}: {
  experimentId: string;
  context: ExperimentContext;
  onChanged: () => void;
}) {
  const record = (signal: -1 | 0 | 1) => {
    recordTrainingObservation({ experimentId, context, signal });
    onChanged();
  };
  return (
    <div className="flex flex-wrap items-center gap-1">
      <span className="mr-1 font-mono text-[0.6875rem] uppercase text-muted-foreground">
        {context}
      </span>
      <Button
        type="button"
        size="sm"
        variant="outline"
        onClick={() => record(1)}
      >
        Better
      </Button>
      <Button
        type="button"
        size="sm"
        variant="outline"
        onClick={() => record(0)}
      >
        Flat
      </Button>
      <Button
        type="button"
        size="sm"
        variant="outline"
        onClick={() => record(-1)}
      >
        Worse
      </Button>
    </div>
  );
}

function ScoreBar({ score }: { score: number }) {
  return (
    <div
      className="mt-2 h-2 overflow-hidden rounded-sm bg-muted"
      aria-hidden="true"
    >
      <div
        className="h-full bg-primary transition-[width]"
        style={{ width: `${Math.max(0, Math.min(100, score))}%` }}
      />
    </div>
  );
}

export function IntelligenceCenterPanel({
  representation,
  world,
  lab,
  intelligence,
  twin,
  retention,
  competitive,
  repertoire,
  onLabChanged,
}: {
  representation: PlayerRepresentationSnapshot;
  world: ChessWorldModel | null;
  lab: AutonomousTrainingLab;
  intelligence: IntelligenceOSModel;
  twin: IntegratedChessDigitalTwin;
  retention: RetentionItem[];
  competitive: CompetitiveIntelligenceModel;
  repertoire: RepertoireEntry[];
  onLabChanged: () => void;
}) {
  const [opponentName, setOpponentName] = useState("");
  const [opponentPgn, setOpponentPgn] = useState("");
  const [prep, setPrep] = useState<TournamentPrepReport | null>(null);
  const [syntheticSeed, setSyntheticSeed] = useState(0);

  const opponentDNA = useMemo(
    () => (prep ? buildOpponentDNA(prep) : null),
    [prep],
  );
  const opponentProfile = useMemo(
    () => (prep ? buildOpponentProfile(prep) : null),
    [prep],
  );
  const synthetic = useMemo(
    () =>
      opponentProfile ? buildSyntheticOpponentProfile(opponentProfile) : null,
    [opponentProfile],
  );
  const competitionPlan = useMemo(
    () =>
      prep && opponentDNA
        ? buildCompetitionPreparationPlan({
            prep,
            opponentDNA,
            representation,
            competitive,
          })
        : null,
    [prep, opponentDNA, representation, competitive],
  );
  const rehearsalChoice = useMemo(
    () =>
      synthetic
        ? selectSyntheticOpponentChoice(synthetic, syntheticSeed)
        : null,
    [synthetic, syntheticSeed],
  );

  const priority = intelligence.recommendations[0] ?? null;
  const weakest = representation.capabilities[0] ?? null;
  const strongest =
    [...representation.capabilities]
      .filter((item) => item.evidence >= 2)
      .sort((a, b) => b.score - a.score)[0] ?? null;
  const retentionRisk = retention[0] ?? null;

  return (
    <div className="space-y-6">
      <section
        id="intelligence-briefing"
        className="scroll-mt-24 surface-forged rounded-sm p-5"
      >
        <div className="flex items-start gap-3">
          <Sparkles
            className="mt-0.5 h-6 w-6 text-primary"
            aria-hidden="true"
          />
          <div>
            <p className="label-eyebrow">Phases 40–44 · Your Chess Today</p>
            <h2 className="mt-1 font-display text-2xl font-bold uppercase">
              Unified intelligence briefing
            </h2>
            <p className="mt-2 max-w-4xl text-sm text-muted-foreground">
              ChessMettle combines the existing evidence graph, Digital Twin,
              Meta-Coach, Capability Model, retention system and the new
              intelligence layers without replacing Stockfish or inventing
              evidence.
            </p>
          </div>
        </div>
        <div className="mt-5 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
          <div className="surface-engraved rounded-sm p-4">
            <p className="label-eyebrow">Priority</p>
            <p className="mt-2 font-semibold">
              {priority?.title ?? "Collect more evidence"}
            </p>
            <p className="mt-1 text-xs text-muted-foreground">
              {priority?.confidence ?? "insufficient"} confidence
            </p>
          </div>
          <div className="surface-engraved rounded-sm p-4">
            <p className="label-eyebrow">Main constraint</p>
            <p className="mt-2 font-semibold">
              {weakest?.label ?? "Not established"}
            </p>
            <p className="mt-1 text-xs text-muted-foreground">
              {weakest
                ? `${weakest.score}/100 · ${weakest.evidence} evidence`
                : "More reviewed chess is required"}
            </p>
          </div>
          <div className="surface-engraved rounded-sm p-4">
            <p className="label-eyebrow">Strongest supported</p>
            <p className="mt-2 font-semibold">
              {strongest?.label ?? "Not established"}
            </p>
            <p className="mt-1 text-xs text-muted-foreground">
              {strongest
                ? `${strongest.score}/100 · ${strongest.confidence}`
                : "No supported estimate yet"}
            </p>
          </div>
          <div className="surface-engraved rounded-sm p-4">
            <p className="label-eyebrow">Retention risk</p>
            <p className="mt-2 font-semibold">
              {retentionRisk?.label ?? "No stored risk"}
            </p>
            <p className="mt-1 text-xs text-muted-foreground">
              {retentionRisk
                ? `${retentionRisk.probability}% estimated retention`
                : "Nothing due"}
            </p>
          </div>
        </div>
      </section>

      <ResponsiveDisclosure
        id="player-map"
        title="Player map"
        description="Unified capability evidence, confidence and trends."
        lazyMount
      >
        <section className="surface-forged rounded-sm p-5">
          <div className="flex items-center gap-2">
            <BrainCircuit className="h-5 w-5 text-primary" aria-hidden="true" />
            <div>
              <p className="label-eyebrow">Player Representation Model</p>
              <h2 className="font-display text-xl font-bold uppercase">
                Unified Player Map
              </h2>
            </div>
          </div>
          <p className="mt-2 text-sm text-muted-foreground">
            {representation.summary}
          </p>
          <div className="mt-4 grid gap-3 md:grid-cols-2 xl:grid-cols-3">
            {representation.capabilities.slice(0, 12).map((item) => (
              <div key={item.id} className="surface-engraved rounded-sm p-4">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <p className="font-semibold">{item.label}</p>
                    <p className="mt-1 font-mono text-[0.6875rem] uppercase text-muted-foreground">
                      {item.domain} · {confidenceLabel(item.confidence)} ·{" "}
                      {item.trend}
                    </p>
                  </div>
                  <span className="font-display text-xl font-bold">
                    {item.score}
                  </span>
                </div>
                <ScoreBar score={item.score} />
                <p className="mt-2 text-xs text-muted-foreground">
                  Evidence {item.evidence} · uncertainty {item.uncertainty}/100
                </p>
              </div>
            ))}
          </div>
        </section>
      </ResponsiveDisclosure>

      <ResponsiveDisclosure
        id="future-map"
        title="Future map"
        description="World-model trajectories and uncertainty."
        lazyMount
      >
        <section className="surface-forged rounded-sm p-5">
          <div className="flex items-center gap-2">
            <MapIcon className="h-5 w-5 text-primary" aria-hidden="true" />
            <div>
              <p className="label-eyebrow">Chess World Model</p>
              <h2 className="font-display text-xl font-bold uppercase">
                Future Map
              </h2>
            </div>
          </div>
          {world ? (
            <>
              <p className="mt-2 text-sm text-muted-foreground">
                {world.summary}
              </p>
              <div className="mt-4 grid gap-3 xl:grid-cols-2">
                {world.trajectories.map((trajectory) => (
                  <div
                    key={trajectory.id}
                    className="surface-engraved rounded-sm p-4"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <p className="font-display text-lg font-bold">
                          {trajectory.san}
                        </p>
                        <p className="font-mono text-[0.6875rem] uppercase text-muted-foreground">
                          {trajectory.engineBacked
                            ? "supplied Stockfish evidence"
                            : "board-only"}{" "}
                          · {trajectory.confidence}
                        </p>
                      </div>
                      <span className="font-mono text-xs">
                        risk {trajectory.practicalRisk}/100
                      </span>
                    </div>
                    <p className="mt-2 text-sm">
                      {trajectory.criticalDecision}
                    </p>
                    <div className="mt-3 grid grid-cols-2 gap-2 text-xs text-muted-foreground">
                      <span>
                        Find probability {trajectory.playerFindProbability}/100
                      </span>
                      <span>
                        Resistance {trajectory.opponentResistance}/100
                      </span>
                    </div>
                    <div className="mt-3 border-t border-border pt-2">
                      {trajectory.transitions.map((transition) => (
                        <p
                          key={transition}
                          className="mt-1 text-xs text-muted-foreground"
                        >
                          • {transition}
                        </p>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
              <p className="mt-3 text-xs text-muted-foreground">
                Future Map uncertainty: {world.uncertainty}/100. Board-only
                branches are structural scenarios, not objective move rankings.
              </p>
            </>
          ) : (
            <p className="mt-3 text-sm text-muted-foreground">
              Review or save a position first. The World Model will not
              fabricate a board state when no FEN exists.
            </p>
          )}
        </section>
      </ResponsiveDisclosure>

      <ResponsiveDisclosure
        id="training-lab"
        title="Training lab"
        description="Experiments, observations and curriculum adaptation."
        lazyMount
      >
        <section className="surface-forged rounded-sm p-5">
          <div className="flex items-center gap-2">
            <FlaskConical className="h-5 w-5 text-primary" aria-hidden="true" />
            <div>
              <p className="label-eyebrow">Autonomous Training Lab</p>
              <h2 className="font-display text-xl font-bold uppercase">
                Experiment, measure, adapt
              </h2>
            </div>
          </div>
          <p className="mt-2 text-sm text-muted-foreground">{lab.summary}</p>

          {lab.suggested ? (
            <div className="mt-4 surface-engraved rounded-sm p-4">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="max-w-3xl">
                  <p className="label-eyebrow">Suggested experiment</p>
                  <p className="mt-2 font-semibold">
                    {lab.suggested.targetCapabilityLabel}
                  </p>
                  <p className="mt-1 text-sm">{lab.suggested.hypothesis}</p>
                  <p className="mt-2 text-xs text-muted-foreground">
                    Baseline {lab.suggested.baseline}/100 ·{" "}
                    {lab.suggested.dosageMinutes} min dose · difficulty{" "}
                    {lab.suggested.difficulty}/100
                  </p>
                </div>
                <Button
                  type="button"
                  onClick={() => {
                    if (!lab.suggested) return;
                    startTrainingExperiment(lab.suggested);
                    onLabChanged();
                  }}
                >
                  Start experiment
                </Button>
              </div>
            </div>
          ) : null}

          {lab.active.map((experiment) => (
            <div
              key={experiment.id}
              className="mt-4 surface-engraved rounded-sm p-4"
            >
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <p className="label-eyebrow">
                    Active · {experiment.targetCapabilityLabel}
                  </p>
                  <p className="mt-2 text-sm">{experiment.hypothesis}</p>
                  <p className="mt-2 text-xs text-muted-foreground">
                    {experiment.observations.length} observations ·{" "}
                    {experiment.result.evidenceStrength} evidence · verdict{" "}
                    {experiment.result.verdict}
                  </p>
                </div>
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  onClick={() => {
                    completeTrainingExperiment(experiment.id);
                    onLabChanged();
                  }}
                >
                  Complete
                </Button>
              </div>
              <div className="mt-3 flex flex-col gap-2 xl:flex-row xl:flex-wrap">
                <ObservationButtons
                  experimentId={experiment.id}
                  context="training"
                  onChanged={onLabChanged}
                />
                <ObservationButtons
                  experimentId={experiment.id}
                  context="transfer"
                  onChanged={onLabChanged}
                />
                <ObservationButtons
                  experimentId={experiment.id}
                  context="retention"
                  onChanged={onLabChanged}
                />
              </div>
              <p className="mt-3 text-xs text-muted-foreground">
                {experiment.result.explanation}
              </p>
            </div>
          ))}

          <div className="mt-4 grid gap-3 md:grid-cols-2">
            <div className="surface-engraved rounded-sm p-4">
              <p className="label-eyebrow">Plateau Lab</p>
              <p className="mt-2 text-sm">{lab.plateau.reason}</p>
              {lab.plateau.nextExperiment ? (
                <p className="mt-2 text-xs text-muted-foreground">
                  Next: {lab.plateau.nextExperiment}
                </p>
              ) : null}
            </div>
            <div className="surface-engraved rounded-sm p-4">
              <p className="label-eyebrow">Curriculum actions</p>
              {lab.curriculumActions.length ? (
                lab.curriculumActions.slice(0, 5).map((action) => (
                  <p
                    key={action.id}
                    className="mt-2 text-xs text-muted-foreground"
                  >
                    <span className="font-semibold text-foreground">
                      {action.action}:
                    </span>{" "}
                    {action.reason}
                  </p>
                ))
              ) : (
                <p className="mt-2 text-xs text-muted-foreground">
                  No evidence-gated curriculum change is justified yet.
                </p>
              )}
            </div>
          </div>
        </section>
      </ResponsiveDisclosure>

      <ResponsiveDisclosure
        id="tournament-intelligence"
        title="Tournament intelligence"
        description="Opponent evidence and deterministic rehearsal."
        lazyMount
      >
        <section className="surface-forged rounded-sm p-5">
          <div className="flex items-center gap-2">
            <Swords className="h-5 w-5 text-primary" aria-hidden="true" />
            <div>
              <p className="label-eyebrow">Competitive Simulation</p>
              <h2 className="font-display text-xl font-bold uppercase">
                Tournament Intelligence
              </h2>
            </div>
          </div>
          <p className="mt-2 max-w-4xl text-sm text-muted-foreground">
            Paste PGNs you already possess. Analysis stays local; observed
            tendencies are labeled by evidence size and never presented as
            certainty about what an opponent will play.
          </p>
          <div className="mt-4 grid gap-3 lg:grid-cols-[240px_1fr_auto] lg:items-end">
            <label className="text-sm" htmlFor="intelligence-opponent-name">
              <span className="label-eyebrow">Opponent</span>
              <Input
                id="intelligence-opponent-name"
                className="mt-2"
                value={opponentName}
                onChange={(event) => setOpponentName(event.target.value)}
                maxLength={80}
                placeholder="Exact PGN name"
              />
            </label>
            <label className="text-sm" htmlFor="intelligence-opponent-pgn">
              <span className="label-eyebrow">Local PGN set</span>
              <Textarea
                id="intelligence-opponent-pgn"
                className="mt-2 min-h-28"
                value={opponentPgn}
                onChange={(event) => setOpponentPgn(event.target.value)}
                maxLength={900000}
                placeholder="Paste one or more opponent PGNs"
              />
            </label>
            <Button
              type="button"
              disabled={!opponentName.trim() || !opponentPgn.trim()}
              onClick={() =>
                setPrep(
                  buildTournamentPrep({
                    pgnText: opponentPgn,
                    opponentName,
                    repertoire,
                  }),
                )
              }
            >
              Build simulation
            </Button>
          </div>

          {opponentProfile && competitionPlan && synthetic ? (
            <div className="mt-5 grid gap-4 xl:grid-cols-2">
              <div className="surface-engraved rounded-sm p-4">
                <div className="flex items-center gap-2">
                  <Microscope
                    className="h-4 w-4 text-primary"
                    aria-hidden="true"
                  />
                  <p className="label-eyebrow">Opponent evidence profile</p>
                </div>
                <p className="mt-2 text-sm">{opponentProfile.summary}</p>
                {opponentProfile.tendencies.slice(0, 5).map((item) => (
                  <div
                    key={item.id}
                    className="mt-3 border-t border-border pt-2"
                  >
                    <div className="flex justify-between gap-3">
                      <p className="text-sm font-semibold">{item.opening}</p>
                      <span className="font-mono text-xs">
                        {item.observedShare}% observed
                      </span>
                    </div>
                    <p className="mt-1 text-xs text-muted-foreground">
                      {item.wording}
                    </p>
                  </div>
                ))}
              </div>
              <div className="surface-engraved rounded-sm p-4">
                <div className="flex items-center gap-2">
                  <Target className="h-4 w-4 text-primary" aria-hidden="true" />
                  <p className="label-eyebrow">Preparation plan</p>
                </div>
                <p className="mt-2 font-semibold">
                  Readiness {competitionPlan.readiness}/100
                </p>
                <p className="mt-1 text-xs text-muted-foreground">
                  {competitionPlan.summary}
                </p>
                <div className="mt-3">
                  {competitionPlan.openingPriorities.slice(0, 4).map((item) => (
                    <p key={item} className="mt-1 text-xs">
                      • {item}
                    </p>
                  ))}
                </div>
                <div className="mt-3 border-t border-border pt-3">
                  <p className="label-eyebrow">Synthetic Opponent rehearsal</p>
                  <p className="mt-2 text-sm font-semibold">
                    {rehearsalChoice?.label ?? "No supported opening choice"}
                  </p>
                  <p className="mt-1 text-xs text-muted-foreground">
                    {synthetic.disclaimer}
                  </p>
                  <Button
                    className="mt-3"
                    type="button"
                    size="sm"
                    variant="outline"
                    disabled={!synthetic.choices.length}
                    onClick={() => setSyntheticSeed((value) => value + 1)}
                  >
                    Next deterministic rehearsal
                  </Button>
                </div>
              </div>
            </div>
          ) : null}
        </section>
      </ResponsiveDisclosure>

      <ResponsiveDisclosure
        id="intelligence-os"
        title="Intelligence OS"
        description="Recommendations, calibration and self-audit."
        lazyMount
      >
        <section className="surface-forged rounded-sm p-5">
          <div className="flex items-center gap-2">
            <Waypoints className="h-5 w-5 text-primary" aria-hidden="true" />
            <div>
              <p className="label-eyebrow">ChessMettle Intelligence OS</p>
              <h2 className="font-display text-xl font-bold uppercase">
                Evidence → action → calibration
              </h2>
            </div>
          </div>
          <p className="mt-2 text-sm text-muted-foreground">
            {intelligence.summary}
          </p>

          <div className="mt-4 grid gap-4 xl:grid-cols-2">
            <div className="surface-engraved rounded-sm p-4">
              <div className="flex items-center gap-2">
                <ChartNoAxesCombined
                  className="h-4 w-4 text-primary"
                  aria-hidden="true"
                />
                <p className="label-eyebrow">Recommendations</p>
              </div>
              {intelligence.recommendations
                .slice(0, 5)
                .map((recommendation) => {
                  const trace = intelligence.traces.find(
                    (item) => item.recommendationId === recommendation.id,
                  );
                  return (
                    <details
                      key={recommendation.id}
                      className="mt-3 border-t border-border pt-3"
                    >
                      <summary className="cursor-pointer text-sm font-semibold">
                        {recommendation.title} · {recommendation.confidence}
                      </summary>
                      <p className="mt-2 text-sm">{recommendation.action}</p>
                      <p className="mt-2 text-xs text-muted-foreground">
                        Measure: {recommendation.measurement}
                      </p>
                      <p className="mt-1 text-xs text-muted-foreground">
                        If it fails: {recommendation.ifItFails}
                      </p>
                      {trace ? (
                        <div className="mt-3 rounded-sm border border-border p-3">
                          <p className="label-eyebrow">Why ChessMettle?</p>
                          <p className="mt-2 text-xs">{trace.interpretation}</p>
                          {trace.evidence.map((item) => (
                            <p
                              key={item}
                              className="mt-1 text-xs text-muted-foreground"
                            >
                              • {item}
                            </p>
                          ))}
                        </div>
                      ) : null}
                    </details>
                  );
                })}
            </div>

            <div className="surface-engraved rounded-sm p-4">
              <div className="flex items-center gap-2">
                <ShieldCheck
                  className="h-4 w-4 text-primary"
                  aria-hidden="true"
                />
                <p className="label-eyebrow">Self-audit</p>
              </div>
              {intelligence.selfAudit.map((finding) => (
                <div
                  key={finding.id}
                  className="mt-3 border-t border-border pt-2"
                >
                  <div className="flex justify-between gap-3">
                    <p className="text-sm font-semibold">{finding.area}</p>
                    <span className="font-mono text-xs uppercase">
                      {finding.severity}
                    </span>
                  </div>
                  <p className="mt-1 text-xs">{finding.finding}</p>
                  <p className="mt-1 text-xs text-muted-foreground">
                    {finding.action}
                  </p>
                </div>
              ))}
            </div>
          </div>

          <div className="mt-4 grid gap-4 md:grid-cols-2">
            <div className="surface-engraved rounded-sm p-4">
              <p className="label-eyebrow">Prediction calibration</p>
              <p className="mt-2 font-display text-3xl font-bold">
                {intelligence.calibration.calibrationScore === null
                  ? "—"
                  : `${intelligence.calibration.calibrationScore}/100`}
              </p>
              <p className="mt-1 text-xs text-muted-foreground">
                {intelligence.calibration.evidence} resolved prediction
                {intelligence.calibration.evidence === 1 ? "" : "s"} ·{" "}
                {intelligence.calibration.verdict} evidence
              </p>
              <p className="mt-2 text-xs">
                {twin.calibrationScore === null
                  ? "Digital Twin calibration is not yet available because no resolved forecast outcomes have been recorded."
                  : `Digital Twin resolved-forecast calibration is ${twin.calibrationScore}/100; Intelligence OS lowers trust when forecasts are poorly calibrated.`}
              </p>
            </div>
            <div className="surface-engraved rounded-sm p-4">
              <p className="label-eyebrow">Competing hypotheses</p>
              {intelligence.hypotheses.slice(0, 4).map((hypothesis) => (
                <div
                  key={hypothesis.id}
                  className="mt-2 border-t border-border pt-2"
                >
                  <p className="text-sm font-semibold">
                    {hypothesis.hypothesis}
                  </p>
                  <p className="mt-1 text-xs text-muted-foreground">
                    {hypothesis.confidence}/100 · {hypothesis.confidenceBand} ·{" "}
                    {hypothesis.status}
                  </p>
                  <p className="mt-1 text-xs">
                    Test: {hypothesis.decisiveTest}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </section>
      </ResponsiveDisclosure>
    </div>
  );
}
