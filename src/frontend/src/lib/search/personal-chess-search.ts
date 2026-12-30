import type { UnifiedChessIdentity } from "@/lib/identity/unified-chess-identity";
import type { SubjectiveEvidenceFile } from "@/lib/intelligence/subjective-evidence";
import type { ReviewLedgerRecord } from "@/lib/player/review-ledger";
import type { RepertoireEntry } from "@/lib/repertoire/repertoire";
import type { CalculationTrace } from "@/lib/training/calculation-profiler";
import type { StoredMistake } from "@/lib/training/mistake-library";
import type { PositionGenome } from "@/lib/training/player-os";
import type { TrainingEvent } from "@/lib/training/progress";

export type PersonalSearchKind =
  | "game"
  | "mistake"
  | "position"
  | "calculation"
  | "training"
  | "repertoire"
  | "subjective";

export interface PersonalChessSearchResult {
  id: string;
  kind: PersonalSearchKind;
  title: string;
  score: number;
  occurredAt: string | null;
  evidence: string[];
  detail: string;
  sourceId: string;
}

export interface PersonalChessSearchIndex {
  identity: UnifiedChessIdentity;
  records: ReviewLedgerRecord[];
  mistakes: StoredMistake[];
  positions: PositionGenome[];
  traces: CalculationTrace[];
  training: TrainingEvent[];
  repertoire: RepertoireEntry[];
  subjective: SubjectiveEvidenceFile;
}

const clamp = (value: number) => Math.max(0, Math.min(100, Math.round(value)));
const words = (value: string) =>
  value
    .toLowerCase()
    .split(/[^a-z0-9>]+/)
    .filter((token) => token.length >= 2);

function textScore(queryTokens: string[], text: string): number {
  const normalized = text.toLowerCase();
  if (!queryTokens.length) return 0;
  const matches = queryTokens.filter((token) =>
    normalized.includes(token),
  ).length;
  return clamp((matches / queryTokens.length) * 72);
}

function timeThresholdSeconds(query: string): number | null {
  const minute = query.match(
    /(?:>|more than|over)\s*(\d+(?:\.\d+)?)\s*(?:minute|min)/i,
  );
  if (minute) return Number(minute[1]) * 60;
  const second = query.match(
    /(?:>|more than|over)\s*(\d+(?:\.\d+)?)\s*(?:second|sec)/i,
  );
  return second ? Number(second[1]) : null;
}

export function searchPersonalChess(
  index: PersonalChessSearchIndex,
  query: string,
  limit = 30,
): PersonalChessSearchResult[] {
  const q = query.trim();
  if (!q) return [];
  const tokens = words(q);
  const results: PersonalChessSearchResult[] = [];
  const wantsBlunder = /blunder|mistake|error/i.test(q);
  const wantsConversion = /winning|convert|conversion/i.test(q);
  const wantsRepeated = /repeat|again|recurr/i.test(q);
  const wantsTraining = /training|trained|after training/i.test(q);
  const wantsCandidate = /candidate/i.test(q);
  const wantsCarlsbad = /carlsbad/i.test(q);
  const threshold = timeThresholdSeconds(q);

  for (const record of index.records) {
    let score = textScore(
      tokens,
      `${record.openingName ?? ""} ${record.repertoireStatus ?? ""} ${record.playerResult} ${record.criticalMoments.map((item) => `${item.patternLabel} ${item.phase}`).join(" ")}`,
    );
    const evidence: string[] = [];
    if (
      threshold !== null &&
      (record.clock.criticalAverageSeconds ?? 0) > threshold
    ) {
      score += 35;
      evidence.push(
        `Critical positions averaged ${record.clock.criticalAverageSeconds}s, above the ${threshold}s query threshold.`,
      );
    }
    if (
      wantsBlunder &&
      record.qualityCounts.blunder + record.qualityCounts.mistake > 0
    ) {
      score += 18;
      evidence.push(
        `${record.qualityCounts.mistake} mistake${record.qualityCounts.mistake === 1 ? "" : "s"} and ${record.qualityCounts.blunder} blunder${record.qualityCounts.blunder === 1 ? "" : "s"}.`,
      );
    }
    if (wantsConversion && record.conversionFailures > 0) {
      score += 30;
      evidence.push(
        `${record.conversionFailures} conversion failure${record.conversionFailures === 1 ? "" : "s"}.`,
      );
    }
    if (score >= 24)
      results.push({
        id: `search:review:${record.id}`,
        kind: "game",
        title: record.openingName ?? "Reviewed game",
        score: clamp(score),
        occurredAt: record.reviewedAt,
        evidence,
        detail: `Review score ${record.reviewScore}; average loss ${record.averageLossCp}cp.`,
        sourceId: record.id,
      });
  }

  for (const mistake of index.mistakes) {
    let score = textScore(
      tokens,
      `${mistake.patternLabel} ${mistake.openingName ?? ""} ${mistake.quality}`,
    );
    const evidence: string[] = [];
    if (wantsRepeated && mistake.occurrences > 1) {
      score += 28;
      evidence.push(`Repeated ${mistake.occurrences} times.`);
    }
    if (
      wantsTraining &&
      mistake.attempts > 0 &&
      mistake.successes < mistake.attempts
    ) {
      score += 24;
      evidence.push(
        `Training record ${mistake.successes}/${mistake.attempts}; weakness persisted after practice.`,
      );
    }
    if (
      wantsBlunder &&
      (mistake.quality === "mistake" || mistake.quality === "blunder")
    )
      score += 15;
    if (score >= 24)
      results.push({
        id: `search:mistake:${mistake.id}`,
        kind: "mistake",
        title: mistake.patternLabel,
        score: clamp(score),
        occurredAt: mistake.lastSeenAt,
        evidence,
        detail: `${mistake.lossCp}cp loss · ${mistake.occurrences} occurrence${mistake.occurrences === 1 ? "" : "s"}.`,
        sourceId: mistake.id,
      });
  }

  for (const position of index.positions) {
    let score = textScore(
      tokens,
      `${position.phase} ${position.structure} ${position.signature}`,
    );
    const evidence: string[] = [];
    if (wantsCarlsbad && /carlsbad/i.test(position.structure)) {
      score += 60;
      evidence.push("Position Genome identifies a Carlsbad structure.");
    }
    if (/winning|conversion/i.test(q) && position.personalDifficulty >= 65) {
      score += 12;
      evidence.push(`Personal difficulty ${position.personalDifficulty}/100.`);
    }
    if (score >= 24)
      results.push({
        id: `search:position:${position.id}`,
        kind: "position",
        title: `${position.structure} · ${position.phase}`,
        score: clamp(score),
        occurredAt: null,
        evidence,
        detail: `Tactical density ${position.tacticalDensity}/100 · candidate entropy ${position.candidateEntropy}/100.`,
        sourceId: position.id,
      });
  }

  for (const trace of index.traces) {
    let score = textScore(
      tokens,
      `${trace.candidates.join(" ")} ${trace.intendedLine.join(" ")} ${trace.expectedReply}`,
    );
    const evidence: string[] = [];
    if (
      wantsCandidate &&
      trace.solution[0] &&
      trace.candidates.includes(trace.solution[0]) &&
      trace.intendedLine[0] !== trace.solution[0]
    ) {
      score += 58;
      evidence.push(
        "The best solution move appeared in the candidate set but was not selected as the intended line.",
      );
    }
    if (threshold !== null && (trace.thinkingSeconds ?? 0) > threshold) {
      score += 30;
      evidence.push(
        `Thinking time ${trace.thinkingSeconds}s exceeded the requested threshold.`,
      );
    }
    if (wantsBlunder && trace.score < 50) score += 18;
    if (score >= 24)
      results.push({
        id: `search:trace:${trace.id}`,
        kind: "calculation",
        title: "Calculation trace",
        score: clamp(score),
        occurredAt: trace.occurredAt,
        evidence,
        detail: `Score ${trace.score}/100 · confidence ${trace.confidence}/100 · ${trace.candidates.length} candidate${trace.candidates.length === 1 ? "" : "s"}.`,
        sourceId: trace.id,
      });
  }

  for (const event of index.training) {
    const score =
      textScore(
        tokens,
        `${event.kind} ${event.label} ${event.success ? "success" : "failure"}`,
      ) + (wantsTraining ? 15 : 0);
    if (score >= 24)
      results.push({
        id: `search:training:${event.id}`,
        kind: "training",
        title: `${event.kind}: ${event.label}`,
        score: clamp(score),
        occurredAt: event.occurredAt,
        evidence: [
          event.success
            ? "Recorded training success."
            : "Recorded training miss.",
        ],
        detail: "Private local training history.",
        sourceId: event.id,
      });
  }

  for (const entry of index.repertoire) {
    const score = textScore(
      tokens,
      `${entry.openingName} ${entry.lineName} ${entry.note} ${entry.eco}`,
    );
    if (score >= 24)
      results.push({
        id: `search:repertoire:${entry.id}`,
        kind: "repertoire",
        title: `${entry.openingName} · ${entry.lineName}`,
        score: clamp(score),
        occurredAt: entry.updatedAt,
        evidence: [`${entry.moves.length} saved plies.`],
        detail: entry.note || `${entry.color} repertoire entry.`,
        sourceId: entry.id,
      });
  }

  for (const recall of index.subjective.recall) {
    const score = textScore(
      tokens,
      `${recall.whereGameChanged} ${recall.worriedMove} ${recall.uncertainty} ${recall.alternativesConsidered} ${recall.intendedPlan}`,
    );
    if (score >= 24)
      results.push({
        id: `search:recall:${recall.id}`,
        kind: "subjective",
        title: "Recall Before Reveal",
        score: clamp(score),
        occurredAt: recall.capturedAt,
        evidence: ["Captured before engine feedback."],
        detail:
          recall.whereGameChanged ||
          recall.uncertainty ||
          recall.intendedPlan ||
          "Subjective game recall.",
        sourceId: recall.id,
      });
  }
  for (const moment of index.subjective.moments) {
    const score = textScore(tokens, `${moment.tags.join(" ")} ${moment.note}`);
    if (score >= 24)
      results.push({
        id: `search:moment:${moment.id}`,
        kind: "subjective",
        title: `Critical moment · ${moment.tags.join(", ") || "untagged"}`,
        score: clamp(score),
        occurredAt: moment.capturedAt,
        evidence: [`Captured as ${moment.captureOrder}.`],
        detail: moment.note || "Critical-moment memory capture.",
        sourceId: moment.id,
      });
  }

  for (const game of index.identity.games) {
    const score = textScore(
      tokens,
      `${game.opponent ?? ""} ${game.openingName ?? ""} ${game.result} ${game.sources.map((source) => source.source).join(" ")}`,
    );
    if (score >= 30)
      results.push({
        id: `search:identity:${game.id}`,
        kind: "game",
        title: game.opponent ? `Game vs ${game.opponent}` : "Unified game",
        score: clamp(score),
        occurredAt: game.playedAt,
        evidence: game.sources.map((source) => `Source: ${source.source}.`),
        detail: `${game.plies} plies · ${game.reviewed ? "reviewed" : "not yet reviewed"}.`,
        sourceId: game.id,
      });
  }

  return results
    .sort(
      (a, b) =>
        b.score - a.score ||
        Date.parse(b.occurredAt ?? "1970-01-01") -
          Date.parse(a.occurredAt ?? "1970-01-01"),
    )
    .slice(0, Math.max(1, Math.min(100, limit)));
}
