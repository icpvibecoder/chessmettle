import type { PlayerIntelligenceModel } from "@/lib/player/player-intelligence";
import type { RepertoireBranchIntelligence } from "@/lib/repertoire/repertoire-intelligence";
import type { EndgameConceptMastery } from "@/lib/training/endgame-mastery";
import type { StoredMistake } from "@/lib/training/mistake-library";

export type SparringPersonality =
  | "grinder"
  | "defender"
  | "tactician"
  | "provoker"
  | "endgame-specialist"
  | "repertoire-punisher"
  | "swindler";
export interface SparringDimensions {
  tacticalPressure: number;
  positionalPressure: number;
  defensiveResistance: number;
  openingPrecision: number;
  endgameStrength: number;
  complicationPreference: number;
  riskTolerance: number;
  counterplayIntensity: number;
}
export interface AdversarialSparringPlan {
  personality: SparringPersonality;
  target: string;
  startFen: string | null;
  dimensions: SparringDimensions;
  rationale: string;
}
export function buildAdversarialSparringPlan(input: {
  model: PlayerIntelligenceModel;
  mistakes: StoredMistake[];
  endgames: EndgameConceptMastery[];
  repertoire: RepertoireBranchIntelligence[];
}): AdversarialSparringPlan {
  const priority = input.model.priorities[0];
  const endgame = input.endgames.find((item) => item.mastery !== null);
  const rep = input.repertoire.find((item) => item.risk !== null);
  let personality: SparringPersonality = "grinder";
  let target = priority?.label ?? "general decision quality";
  if (priority?.id === "conversion") personality = "defender";
  else if (priority?.id === "defense") personality = "swindler";
  else if (priority?.id === "tactical-vision" || priority?.id === "calculation")
    personality = "tactician";
  else if (
    priority?.id === "endgame" ||
    (endgame?.mastery !== null && endgame !== undefined && endgame.mastery < 60)
  ) {
    personality = "endgame-specialist";
    target = endgame?.label ?? "endgame technique";
  } else if (rep?.risk !== null && rep !== undefined && rep.risk >= 60) {
    personality = "repertoire-punisher";
    target = `${rep.opening}: ${rep.line}`;
  }
  const base =
    personality === "tactician"
      ? {
          tacticalPressure: 90,
          positionalPressure: 50,
          defensiveResistance: 65,
          openingPrecision: 70,
          endgameStrength: 60,
          complicationPreference: 90,
          riskTolerance: 85,
          counterplayIntensity: 80,
        }
      : personality === "defender"
        ? {
            tacticalPressure: 45,
            positionalPressure: 70,
            defensiveResistance: 95,
            openingPrecision: 70,
            endgameStrength: 85,
            complicationPreference: 45,
            riskTolerance: 30,
            counterplayIntensity: 75,
          }
        : personality === "endgame-specialist"
          ? {
              tacticalPressure: 45,
              positionalPressure: 75,
              defensiveResistance: 85,
              openingPrecision: 65,
              endgameStrength: 95,
              complicationPreference: 35,
              riskTolerance: 25,
              counterplayIntensity: 65,
            }
          : personality === "repertoire-punisher"
            ? {
                tacticalPressure: 65,
                positionalPressure: 70,
                defensiveResistance: 70,
                openingPrecision: 95,
                endgameStrength: 70,
                complicationPreference: 70,
                riskTolerance: 55,
                counterplayIntensity: 75,
              }
            : personality === "swindler"
              ? {
                  tacticalPressure: 80,
                  positionalPressure: 55,
                  defensiveResistance: 90,
                  openingPrecision: 60,
                  endgameStrength: 70,
                  complicationPreference: 90,
                  riskTolerance: 90,
                  counterplayIntensity: 95,
                }
              : {
                  tacticalPressure: 55,
                  positionalPressure: 90,
                  defensiveResistance: 80,
                  openingPrecision: 75,
                  endgameStrength: 80,
                  complicationPreference: 45,
                  riskTolerance: 35,
                  counterplayIntensity: 70,
                };
  const mistake = [...input.mistakes].sort(
    (a, b) => b.occurrences - a.occurrences || b.lossCp - a.lossCp,
  )[0];
  return {
    personality,
    target,
    startFen: mistake?.fen ?? null,
    dimensions: base,
    rationale: `Designed to expose ${target.toLowerCase()} using your current evidence rather than maximize raw engine strength.`,
  };
}
