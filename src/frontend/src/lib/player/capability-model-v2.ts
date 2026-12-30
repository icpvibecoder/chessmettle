import type { PlayerIntelligenceModel } from "@/lib/player/player-intelligence";
import type { RepertoireBranchIntelligence } from "@/lib/repertoire/repertoire-intelligence";
import type { CalculationFingerprint } from "@/lib/training/calculation-profiler";
import type { EndgameConceptMastery } from "@/lib/training/endgame-mastery";
import type { RetentionItem } from "@/lib/training/retention-engine";

export interface CapabilityLeaf {
  id: string;
  label: string;
  score: number;
  evidence: number;
  confidence: string;
}
export interface CapabilityGroup {
  id: string;
  label: string;
  score: number;
  children: CapabilityLeaf[];
}
export interface CurriculumItem {
  id: string;
  minutes: number;
  title: string;
  reason: string;
  kind: "calculation" | "endgame" | "repertoire" | "sparring" | "retention";
  priority: number;
}
export interface CapabilityModel {
  groups: CapabilityGroup[];
  curriculum: CurriculumItem[];
  summary: string;
}
const mean = (v: number[]) =>
  v.length ? Math.round(v.reduce((a, b) => a + b, 0) / v.length) : null;

export function buildCapabilityModel(input: {
  model: PlayerIntelligenceModel;
  calculation: CalculationFingerprint;
  endgames: EndgameConceptMastery[];
  repertoire: RepertoireBranchIntelligence[];
  retention: RetentionItem[];
}): CapabilityModel {
  const skill = (id: string) =>
    input.model.skills.find((s) => s.id === id)?.score ?? null;
  const ev = (id: string) =>
    input.model.skills.find((s) => s.id === id)?.evidence ?? 0;
  const groups: CapabilityGroup[] = [];
  const addSkillGroup = (
    id: string,
    label: string,
    skillId: string,
    childLabel: string,
  ) => {
    const score = skill(skillId);
    if (score !== null)
      groups.push({
        id,
        label,
        score,
        children: [
          {
            id: skillId,
            label: childLabel,
            score,
            evidence: ev(skillId),
            confidence: "measured",
          },
        ],
      });
  };
  addSkillGroup(
    "tactical",
    "Tactical ability",
    "tactical-vision",
    "Pattern recognition",
  );
  if (input.calculation.evidence > 0) {
    const calc = [
      [
        "candidates",
        "Candidate generation",
        input.calculation.candidateGeneration,
      ],
      ["visualization", "Visualization", input.calculation.visualization],
      [
        "resources",
        "Opponent resources",
        input.calculation.opponentResourceDetection,
      ],
      ["efficiency", "Search efficiency", input.calculation.searchEfficiency],
    ].flatMap(([id, label, score]) =>
      typeof score === "number"
        ? [
            {
              id: id as string,
              label: label as string,
              score,
              evidence: input.calculation.evidence,
              confidence: input.calculation.evidence >= 6 ? "moderate" : "low",
            },
          ]
        : [],
    );
    const score = mean(calc.map((x) => x.score));
    if (score !== null)
      groups.push({
        id: "calculation",
        label: "Calculation",
        score,
        children: calc,
      });
  }
  addSkillGroup(
    "positional",
    "Positional understanding",
    "middlegame",
    "Middlegame handling",
  );
  const openingLeaves = input.repertoire.slice(0, 5).flatMap((r) => {
    const values = [r.recall, r.understanding, r.handling].filter(
      (v): v is number => v !== null,
    );
    const score = mean(values);
    return score === null
      ? []
      : [
          {
            id: r.id,
            label: r.line,
            score,
            evidence: r.evidence,
            confidence: r.evidence >= 10 ? "moderate" : "low",
          },
        ];
  });
  const openingScore =
    mean(openingLeaves.map((x) => x.score)) ?? skill("opening-recall");
  if (openingScore !== null)
    groups.push({
      id: "opening",
      label: "Opening ability",
      score: openingScore,
      children: openingLeaves,
    });
  const endgameLeaves = input.endgames.slice(0, 6).flatMap((e) =>
    e.mastery === null
      ? []
      : [
          {
            id: e.id,
            label: e.label,
            score: e.mastery,
            evidence: e.evidence.evidence,
            confidence: e.evidence.confidence,
          },
        ],
  );
  const endgameScore =
    mean(endgameLeaves.map((x) => x.score)) ?? skill("endgame");
  if (endgameScore !== null)
    groups.push({
      id: "endgame",
      label: "Endgames",
      score: endgameScore,
      children: endgameLeaves,
    });
  const practicalLeaves = [
    ["time", "Time management", "time-management"],
    ["conversion", "Conversion", "conversion"],
    ["defense", "Defense", "defense"],
  ] as const;
  const practicalChildren = practicalLeaves.flatMap(([id, label, skillId]) => {
    const score = skill(skillId);
    return score === null
      ? []
      : [{ id, label, score, evidence: ev(skillId), confidence: "measured" }];
  });
  const practicalScore = mean(practicalChildren.map((x) => x.score));
  if (practicalScore !== null)
    groups.push({
      id: "practical",
      label: "Practical chess",
      score: practicalScore,
      children: practicalChildren,
    });
  const weakestEnd = input.endgames.find((item) => item.mastery !== null);
  const weakRep = input.repertoire.find((item) => item.risk !== null);
  const weakRet = input.retention[0];
  const curriculum: CurriculumItem[] = (
    [
      {
        id: "calc",
        minutes: 8,
        title: input.calculation.evidence
          ? `Calculation: ${input.calculation.primaryFailure}`
          : "Calculation diagnostic",
        reason: input.calculation.evidence
          ? "Lowest measured calculation-fingerprint signal."
          : "Collect calculation evidence before assigning a weakness.",
        kind: "calculation",
        priority:
          input.calculation.evidence &&
          input.calculation.opponentResourceDetection !== null
            ? 100 - input.calculation.opponentResourceDetection
            : 25,
      },
      {
        id: "end",
        minutes: 12,
        title: weakestEnd ? weakestEnd.label : "Endgame diagnostic",
        reason:
          weakestEnd?.prescription ?? "Collect qualified endgame evidence.",
        kind: "endgame",
        priority:
          weakestEnd?.mastery === null || weakestEnd === undefined
            ? 25
            : 100 - weakestEnd.mastery,
      },
      {
        id: "rep",
        minutes: 5,
        title: weakRep
          ? `${weakRep.opening}: ${weakRep.line}`
          : "Repertoire diagnostic",
        reason: weakRep?.reason ?? "Collect repertoire evidence.",
        kind: "repertoire",
        priority: weakRep?.risk ?? 25,
      },
      {
        id: "spar",
        minutes: 20,
        title: "Adversarial sparring",
        reason:
          "One game targeted at the current highest-value measured weakness.",
        kind: "sparring",
        priority: groups.length ? 65 : 20,
      },
      {
        id: "ret",
        minutes: 8,
        title: weakRet ? `Retention: ${weakRet.label}` : "Retention test",
        reason:
          weakRet?.reason ??
          "Collect a qualified practice event before estimating retention.",
        kind: "retention",
        priority: weakRet ? 100 - weakRet.probability : 25,
      },
    ] as CurriculumItem[]
  ).sort((a, b) => b.priority - a.priority);
  return {
    groups,
    curriculum,
    summary: groups.length
      ? `Next plan emphasizes ${curriculum[0]?.title ?? "balanced maintenance"}; every displayed score is tied to measured local evidence.`
      : "No capability score is assigned yet. Complete qualified reviews or training to establish a baseline.",
  };
}
