import { ENDGAMES } from "@/data/endgames";
import type { ReviewLedgerRecord } from "@/lib/player/review-ledger";
import { summarizeEvidence } from "@/lib/training/evidence-ledger";
import type { StoredMistake } from "@/lib/training/mistake-library";
import type { TrainingProgress } from "@/lib/training/progress";

export type EndgameState =
  | "unknown"
  | "knowledge-gap"
  | "recognition-gap"
  | "execution-gap"
  | "stable"
  | "relapsing";

export interface EndgameConceptMastery {
  id: string;
  label: string;
  prerequisites: string[];
  mastery: number | null;
  state: EndgameState;
  evidence: ReturnType<typeof summarizeEvidence>;
  prescription: string;
}

const EXTRA = [
  ["distant-opposition", "Distant opposition", ["opposition"]],
  ["triangulation", "Triangulation", ["opposition"]],
  ["zugzwang", "Zugzwang", ["opposition"]],
  ["vancura", "Vancura defence", ["rook-pawn-endings"]],
  ["rook-activity", "Rook activity", ["rook-pawn-endings"]],
  ["rook-behind-pawn", "Rook behind passed pawn", ["rook-activity"]],
  ["cut-off-king", "Cutting off the king", ["rook-activity"]],
  ["outside-passed-pawn", "Outside passed pawn", ["key-squares"]],
  ["connected-passers", "Connected passed pawns", ["key-squares"]],
  ["wrong-colour-bishop", "Wrong-coloured bishop", []],
  ["fortress", "Fortress concepts", []],
  ["king-activity", "King activity", ["opposition"]],
  ["pawn-breakthrough", "Pawn breakthroughs", ["key-squares"]],
  ["queen-endings", "Queen endings", []],
  ["minor-piece-endings", "Minor-piece endings", []],
  ["bishop-v-knight", "Bishop vs knight", ["minor-piece-endings"]],
  [
    "same-colour-bishops",
    "Same-coloured bishop endings",
    ["minor-piece-endings"],
  ],
  [
    "opposite-colour-bishops",
    "Opposite-coloured bishop endings",
    ["minor-piece-endings"],
  ],
] as const;

function conceptEvidence() {
  // Review-level endgame scores and generic endgame mistakes are not concept-specific.
  // Assigning them to every Lucena/opposition/etc. concept would fabricate mastery.
  return summarizeEvidence([]);
}

export function buildEndgameMastery(input: {
  mistakes: StoredMistake[];
  records: ReviewLedgerRecord[];
  progress: TrainingProgress;
}): EndgameConceptMastery[] {
  // Aggregate endgame progress is practice activity, not concept-specific mastery.
  // C5.3 reserves mastery/stability for distinct qualified positions plus delayed/transfer evidence.
  void input.mistakes;
  void input.records;
  const concepts = [
    ...ENDGAMES.map((item) => ({
      id: item.slug,
      label: item.name,
      prerequisites:
        item.slug === "lucena-position" || item.slug === "philidor-position"
          ? ["rook-pawn-endings"]
          : ([] as string[]),
    })),
    ...EXTRA.map(([id, label, prerequisites]) => ({
      id,
      label,
      prerequisites: [...prerequisites],
    })),
  ];
  return concepts.map((concept) => {
    const evidence = conceptEvidence();
    const attempts = input.progress.endgameAttempts[concept.id] ?? 0;
    const successes = Math.min(
      attempts,
      input.progress.endgameSuccesses[concept.id] ?? 0,
    );
    const practice =
      attempts > 0
        ? `${successes}/${attempts} practice successes recorded; these repetitions do not establish concept mastery.`
        : "No practice recorded yet.";
    return {
      ...concept,
      mastery: null,
      state: "unknown" as const,
      evidence,
      prescription: `${practice} Demonstrate ${concept.label} across distinct blind positions, varied defense and a time-separated retest before ChessMettle assigns mastery.`,
    };
  });
}
