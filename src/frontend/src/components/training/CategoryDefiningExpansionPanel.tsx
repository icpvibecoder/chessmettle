import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { coachMarketplaceReadiness } from "@/lib/ecosystem/coach-marketplace";
import { CHESSANVIL_PROTOCOL_VERSION } from "@/lib/ecosystem/training-module-protocol";
import type { UnifiedChessIdentity } from "@/lib/identity/unified-chess-identity";
import type { IntegratedChessDigitalTwin } from "@/lib/intelligence/chess-digital-twin";
import type {
  IndependentBenchmarkReport,
  SkillGeneralizationReport,
} from "@/lib/intelligence/generalization";
import type { PredictiveWeakness } from "@/lib/intelligence/predictive-weakness";
import type { RepertoireRedTeamReport } from "@/lib/intelligence/repertoire-red-team";
import type { ConfidenceCalibrationSummary } from "@/lib/intelligence/subjective-evidence";
import type { CapabilityModel } from "@/lib/player/capability-model-v2";
import {
  buildChessSkillPassport,
  serializeSkillPassport,
} from "@/lib/player/skill-passport";
import type { RepertoireBranchIntelligence } from "@/lib/repertoire/repertoire-intelligence";
import {
  type ResearchConsent,
  defaultResearchConsent,
  prepareResearchContribution,
  readResearchConsent,
  saveResearchConsent,
} from "@/lib/research/network-learning";
import {
  type PersonalChessSearchIndex,
  type PersonalChessSearchResult,
  searchPersonalChess,
} from "@/lib/search/personal-chess-search";
import {
  type ChessSeason,
  type SeasonDuration,
  buildSeasonReport,
  createChessSeason,
  readChessSeasons,
  saveChessSeason,
} from "@/lib/training/chess-seasons";
import { simulateTrainingAllocations } from "@/lib/training/counterfactual-training-simulator";
import type { MetaCoachModel } from "@/lib/training/meta-coach";
import type { PlayerOSModel } from "@/lib/training/player-os";
import {
  BrainCircuit,
  Database,
  FlaskConical,
  Network,
  Search,
  ShieldCheck,
  Swords,
  Waypoints,
} from "lucide-react";
import { useMemo, useState } from "react";

export function CategoryDefiningExpansionPanel({
  twin,
  predictions,
  generalization,
  benchmarks,
  identity,
  redTeam,
  searchIndex,
  meta,
  playerOS,
  capability,
  repertoire,
  confidenceCalibration,
}: {
  twin: IntegratedChessDigitalTwin;
  predictions: PredictiveWeakness[];
  generalization: SkillGeneralizationReport[];
  benchmarks: IndependentBenchmarkReport[];
  identity: UnifiedChessIdentity;
  redTeam: RepertoireRedTeamReport;
  searchIndex: PersonalChessSearchIndex;
  meta: MetaCoachModel;
  playerOS: PlayerOSModel;
  capability: CapabilityModel;
  repertoire: RepertoireBranchIntelligence[];
  confidenceCalibration: ConfidenceCalibrationSummary;
}) {
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<PersonalChessSearchResult[]>([]);
  const [hours, setHours] = useState("30");
  const [seasonGoal, setSeasonGoal] = useState("");
  const [seasons, setSeasons] = useState<ChessSeason[]>(() =>
    readChessSeasons(),
  );
  const [consent, setConsent] = useState<ResearchConsent>(() =>
    readResearchConsent(),
  );
  const plans = useMemo(
    () =>
      simulateTrainingAllocations({
        meta,
        playerOS,
        totalHours: Math.max(1, Number(hours) || 30),
        horizonDays: 30,
      }),
    [meta, playerOS, hours],
  );
  const passport = useMemo(
    () =>
      buildChessSkillPassport({
        capability,
        playerOS,
        repertoire,
        generalization,
        identity,
      }),
    [capability, playerOS, repertoire, generalization, identity],
  );
  const contribution = useMemo(
    () =>
      prepareResearchContribution({
        consent,
        playerOS,
        generalization,
        evidenceCount: identity.rawEvidenceCount,
      }),
    [consent, playerOS, generalization, identity.rawEvidenceCount],
  );
  const marketplace = useMemo(
    () =>
      coachMarketplaceReadiness({
        identityVerification: false,
        moderation: false,
        paymentSafeguards: false,
        disputeProcess: false,
        permissionAuditLog: false,
      }),
    [],
  );
  const topGeneralization = generalization[0];
  const topPlan = plans[0];
  const activeSeason =
    seasons.find((season) => season.status === "active") ?? null;
  const activeSeasonReport = activeSeason
    ? buildSeasonReport({ season: activeSeason, playerOS, generalization })
    : null;

  const toggleResearch = () => {
    const next: ResearchConsent = consent.enabled
      ? defaultResearchConsent()
      : {
          version: 1,
          enabled: true,
          updatedAt: new Date().toISOString(),
          scopes: {
            aggregateTrainingOutcomes: true,
            aggregateRetention: true,
            aggregateTransfer: true,
            aggregateCohorts: true,
          },
        };
    setConsent(saveResearchConsent(next));
  };

  return (
    <section className="surface-forged rounded-sm p-5">
      <div className="flex items-start gap-3">
        <BrainCircuit
          className="mt-0.5 h-6 w-6 text-primary"
          aria-hidden="true"
        />
        <div>
          <p className="label-eyebrow">
            Phases 37–39 · Category-Defining Expansion
          </p>
          <h2 className="mt-1 font-display text-2xl font-bold uppercase">
            From analysis app to lifelong chess operating system
          </h2>
          <p className="mt-2 max-w-4xl text-sm text-muted-foreground">
            Observed evidence, bounded inference and prediction remain visibly
            separate. The existing Player Graph, Chess MRI, PlayerOS and Omega
            models are reused rather than replaced.
          </p>
        </div>
      </div>

      <div className="mt-5 grid gap-4 xl:grid-cols-4">
        <div className="surface-engraved rounded-sm p-4">
          <div className="flex items-center gap-2">
            <Waypoints className="h-4 w-4 text-primary" aria-hidden="true" />
            <p className="label-eyebrow">Integrated Digital Twin</p>
          </div>
          <p className="mt-2 font-display text-3xl font-bold">
            {twin.calibrationScore === null
              ? "—"
              : `${twin.calibrationScore}/100`}
          </p>
          <p className="text-xs text-muted-foreground">
            {twin.calibrationScore === null
              ? "Calibration pending resolved forecasts"
              : "Resolved forecast calibration"}{" "}
            · {twin.evidenceVolume} weighted evidence · uncertainty{" "}
            {twin.uncertainty}/100
          </p>
          <p className="mt-3 text-sm">{twin.summary}</p>
          <div className="mt-3 space-y-2">
            {twin.tendencies.slice(0, 3).map((item) => (
              <div key={item.id} className="border-t border-border pt-2">
                <div className="flex justify-between gap-3">
                  <span className="text-sm font-semibold">{item.label}</span>
                  <span className="font-mono text-xs">
                    {item.probability}/100
                  </span>
                </div>
                <p className="text-xs text-muted-foreground">
                  {item.state} · {item.confidence} · {item.evidence} evidence
                </p>
              </div>
            ))}
          </div>
        </div>

        <div className="surface-engraved rounded-sm p-4">
          <div className="flex items-center gap-2">
            <ShieldCheck className="h-4 w-4 text-primary" aria-hidden="true" />
            <p className="label-eyebrow">Predictive Weakness Engine</p>
          </div>
          {predictions.slice(0, 3).map((item) => (
            <div
              key={item.id}
              className="mt-3 border-t border-border pt-3 first:mt-2 first:border-0 first:pt-0"
            >
              <div className="flex justify-between gap-3">
                <p className="text-sm font-semibold">{item.label}</p>
                <span className="font-mono text-xs">risk {item.risk}</span>
              </div>
              <p className="mt-1 text-xs text-muted-foreground">
                Predicted · {item.confidence} confidence · {item.evidence}{" "}
                evidence
              </p>
              <p className="mt-1 text-xs">{item.proactiveTraining}</p>
            </div>
          ))}
        </div>

        <div className="surface-engraved rounded-sm p-4">
          <div className="flex items-center gap-2">
            <FlaskConical className="h-4 w-4 text-primary" aria-hidden="true" />
            <p className="label-eyebrow">Generalization + Benchmarks</p>
          </div>
          <p className="mt-2 text-sm">
            {topGeneralization
              ? `${topGeneralization.skillId}: ${topGeneralization.verdict}`
              : "Transfer evidence is still insufficient."}
          </p>
          {topGeneralization ? (
            <p className="mt-1 text-xs text-muted-foreground">
              Training {topGeneralization.training ?? "—"} · near{" "}
              {topGeneralization.near ?? "—"} · far{" "}
              {topGeneralization.far ?? "—"} · novel{" "}
              {topGeneralization.novel ?? "—"}
            </p>
          ) : null}
          <div className="mt-3 border-t border-border pt-3">
            <p className="text-xs text-muted-foreground">
              Independent benchmark skills with trustworthy isolation:{" "}
              {benchmarks.filter((item) => item.trustworthy).length}/
              {benchmarks.length || 0}
            </p>
            <p className="mt-2 text-xs">
              Training success is not labelled mastery until it survives
              separated transfer evidence.
            </p>
          </div>
        </div>

        <div className="surface-engraved rounded-sm p-4">
          <div className="flex items-center gap-2">
            <BrainCircuit className="h-4 w-4 text-primary" aria-hidden="true" />
            <p className="label-eyebrow">Confidence Calibration</p>
          </div>
          <p className="mt-2 font-display text-3xl font-bold">
            {confidenceCalibration.calibration}/100
          </p>
          <p className="text-xs text-muted-foreground">
            {confidenceCalibration.evidence} uncontaminated decision
            {confidenceCalibration.evidence === 1 ? "" : "s"}
          </p>
          <div className="mt-3 grid grid-cols-2 gap-2 text-xs">
            <span>
              Overconfident{" "}
              <strong>{confidenceCalibration.overconfidence}</strong>
            </span>
            <span>
              Underconfident{" "}
              <strong>{confidenceCalibration.underconfidence}</strong>
            </span>
            <span>
              Correct but distrusted{" "}
              <strong>{confidenceCalibration.correctButDistrusted}</strong>
            </span>
            <span>
              Incorrect but certain{" "}
              <strong>{confidenceCalibration.incorrectButCertain}</strong>
            </span>
          </div>
          <p className="mt-3 text-xs text-muted-foreground">
            Confidence is captured before feedback so later engine information
            cannot contaminate the record.
          </p>
        </div>
      </div>

      <div className="mt-4 grid gap-4 xl:grid-cols-2">
        <div className="surface-engraved rounded-sm p-4">
          <div className="flex items-center gap-2">
            <Database className="h-4 w-4 text-primary" aria-hidden="true" />
            <p className="label-eyebrow">Unified Chess Identity</p>
          </div>
          <p className="mt-2 font-semibold">{identity.summary}</p>
          <div className="mt-3 flex flex-wrap gap-2 font-mono text-[0.6875rem] uppercase text-muted-foreground">
            {Object.entries(identity.sourceCounts)
              .filter(([, count]) => count > 0)
              .map(([source, count]) => (
                <span key={source}>
                  {source}: {count}
                </span>
              ))}
          </div>
          <p className="mt-2 text-xs text-muted-foreground">
            Every normalized game keeps source provenance; duplicates merge
            evidence instead of silently overwriting source history.
          </p>
        </div>

        <div className="surface-engraved rounded-sm p-4">
          <div className="flex items-center gap-2">
            <Swords className="h-4 w-4 text-primary" aria-hidden="true" />
            <p className="label-eyebrow">Repertoire Red Team</p>
          </div>
          <p className="mt-2 font-semibold">{redTeam.summary}</p>
          {redTeam.pressurePoints.slice(0, 3).map((item) => (
            <div key={item.id} className="mt-3 border-t border-border pt-2">
              <div className="flex justify-between gap-2">
                <p className="text-sm font-semibold">
                  {item.opening} · {item.line}
                </p>
                <span className="font-mono text-xs">{item.severity}/100</span>
              </div>
              <p className="mt-1 text-xs text-muted-foreground">
                {item.action}
              </p>
            </div>
          ))}
        </div>
      </div>

      <div className="mt-4 surface-engraved rounded-sm p-4">
        <div className="flex items-center gap-2">
          <Search className="h-4 w-4 text-primary" aria-hidden="true" />
          <p className="label-eyebrow">Personal Chess Search</p>
        </div>
        <form
          className="mt-3 flex flex-col gap-2 sm:flex-row"
          onSubmit={(event) => {
            event.preventDefault();
            setResults(searchPersonalChess(searchIndex, query));
          }}
        >
          <Input
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Try: Find games where I spent >2 minutes and still blundered"
            aria-label="Search your chess history"
          />
          <Button type="submit">Search</Button>
        </form>
        {results.length ? (
          <div className="mt-3 grid gap-2 lg:grid-cols-2">
            {results.slice(0, 8).map((result) => (
              <div
                key={result.id}
                className="rounded-sm border border-border p-3"
              >
                <div className="flex justify-between gap-3">
                  <p className="text-sm font-semibold">{result.title}</p>
                  <span className="font-mono text-xs">{result.kind}</span>
                </div>
                <p className="mt-1 text-xs text-muted-foreground">
                  {result.detail}
                </p>
                {result.evidence.slice(0, 2).map((fact) => (
                  <p key={fact} className="mt-1 text-xs">
                    • {fact}
                  </p>
                ))}
              </div>
            ))}
          </div>
        ) : (
          <p className="mt-2 text-xs text-muted-foreground">
            Search stays on-device and spans reviewed games, mistakes, Position
            Genomes, calculation traces, training, repertoire and pre-engine
            subjective evidence.
          </p>
        )}
      </div>

      <div className="mt-4 grid gap-4 xl:grid-cols-4">
        <div className="surface-engraved rounded-sm p-4">
          <p className="label-eyebrow">Counterfactual Training Simulator</p>
          <label className="mt-3 block text-xs" htmlFor="counterfactual-hours">
            Hours available before target
          </label>
          <Input
            id="counterfactual-hours"
            className="mt-1"
            inputMode="numeric"
            value={hours}
            onChange={(event) => setHours(event.target.value)}
          />
          {topPlan ? (
            <>
              <p className="mt-3 text-sm font-semibold">{topPlan.title}</p>
              <p className="mt-1 text-xs text-muted-foreground">
                Expected gain {topPlan.expectedOverallGain}/100 · transfer{" "}
                {topPlan.transferPotential}/100 · imbalance risk{" "}
                {topPlan.imbalanceRisk}/100.
              </p>
              <p className="mt-2 text-xs">{topPlan.caveat}</p>
            </>
          ) : null}
        </div>

        <div className="surface-engraved rounded-sm p-4">
          <p className="label-eyebrow">Personal Chess Seasons</p>
          {activeSeason ? (
            <>
              <p className="mt-2 text-sm font-semibold">{activeSeason.title}</p>
              <p className="mt-1 text-xs">
                {activeSeason.goal || "Structured development cycle"}
              </p>
              <p className="mt-2 text-xs text-muted-foreground">
                {activeSeason.durationDays} days ·{" "}
                {activeSeason.workloadMinutesPerWeek} min/week · baseline frozen{" "}
                {new Date(activeSeason.startedAt).toLocaleDateString()}
              </p>
              {activeSeasonReport ? (
                <p className="mt-2 text-xs">{activeSeasonReport.summary}</p>
              ) : null}
            </>
          ) : (
            <>
              <Input
                className="mt-3"
                value={seasonGoal}
                onChange={(event) => setSeasonGoal(event.target.value)}
                placeholder="Season goal"
                aria-label="Chess season goal"
              />
              <div className="mt-3 flex flex-wrap gap-2">
                {([30, 90, 180] as SeasonDuration[]).map((duration) => (
                  <Button
                    key={duration}
                    type="button"
                    size="sm"
                    variant="outline"
                    onClick={() => {
                      const created = createChessSeason({
                        title:
                          duration === 180
                            ? "6-month development season"
                            : `${duration}-day development season`,
                        durationDays: duration,
                        goal: seasonGoal,
                        playerOS,
                        meta,
                      });
                      setSeasons(saveChessSeason(created));
                      setSeasonGoal("");
                    }}
                  >
                    {duration === 180 ? "6 months" : `${duration} days`}
                  </Button>
                ))}
              </div>
              <p className="mt-2 text-xs text-muted-foreground">
                Each season freezes a baseline, benchmark targets and
                maintenance priorities for later transfer-aware reporting.
              </p>
            </>
          )}
        </div>

        <div className="surface-engraved rounded-sm p-4">
          <p className="label-eyebrow">Chess Skill Passport</p>
          <p className="mt-2 text-sm font-semibold">
            Private by default · {passport.evidenceVolume} evidence
          </p>
          <p className="mt-1 text-xs text-muted-foreground">
            {passport.verifiedMastery.length} skill
            {passport.verifiedMastery.length === 1 ? "" : "s"} currently show
            generalization evidence. No single synthetic rating is created.
          </p>
          <p className="mt-2 text-xs">{passport.privacyNotice}</p>
          <Button
            className="mt-3"
            type="button"
            size="sm"
            variant="outline"
            onClick={() => {
              if (typeof window === "undefined") return;
              const blob = new Blob([serializeSkillPassport(passport)], {
                type: "application/json",
              });
              const href = URL.createObjectURL(blob);
              const anchor = document.createElement("a");
              anchor.href = href;
              anchor.download = `chessmettle-skill-passport-${new Date().toISOString().slice(0, 10)}.json`;
              anchor.click();
              URL.revokeObjectURL(href);
            }}
          >
            Download private JSON
          </Button>
        </div>

        <div className="surface-engraved rounded-sm p-4">
          <div className="flex items-center gap-2">
            <Network className="h-4 w-4 text-primary" aria-hidden="true" />
            <p className="label-eyebrow">Research + Ecosystem</p>
          </div>
          <p className="mt-2 text-xs text-muted-foreground">
            Research contribution is explicit opt-in and strips raw games, raw
            notes and stable user IDs before any future aggregation layer.
          </p>
          <Button
            className="mt-3"
            type="button"
            size="sm"
            variant={consent.enabled ? "default" : "outline"}
            onClick={toggleResearch}
          >
            {consent.enabled
              ? "Research opt-in active"
              : "Opt in to aggregate research"}
          </Button>
          <p className="mt-2 text-xs">
            {contribution
              ? `Privacy-safe contribution prepared locally with ${contribution.skillOutcomes.length} coarse skill outcome${contribution.skillOutcomes.length === 1 ? "" : "s"}. No upload is performed by this phase.`
              : "No research contribution is prepared without opt-in."}
          </p>
          <div className="mt-3 border-t border-border pt-3 text-xs text-muted-foreground">
            <p>
              Coach marketplace:{" "}
              {marketplace.launchable
                ? "ready"
                : `blocked by ${marketplace.blockers.length} required safeguard${marketplace.blockers.length === 1 ? "" : "s"}`}
            </p>
            <p>
              Training module protocol: {CHESSANVIL_PROTOCOL_VERSION} ·
              internal/sandboxed · no network/backend/raw-account access.
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}
