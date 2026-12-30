export type Phase45Target =
  | "objective"
  | "human"
  | "clock-risk"
  | "teaching"
  | "opening"
  | "tablebase"
  | "learning-outcome";

export interface Phase45SourceEntry {
  id: string;
  label: string;
  url: string;
  license: string;
  target: Phase45Target[];
  acquisition: "reference-only" | "local-opt-in";
  checksum: string | null;
  rightsStatus:
    | "verified-source-description"
    | "requires-file-level-review"
    | "user-consent-required";
  requirements: string[];
}

export const PHASE45_SOURCE_REGISTRY: readonly Phase45SourceEntry[] = [
  {
    id: "lichess-rated-games",
    label: "Lichess rated standard games",
    url: "https://database.lichess.org/#standard_games",
    license: "CC0 export project",
    target: ["human", "clock-risk", "opening"],
    acquisition: "reference-only",
    checksum: null,
    rightsStatus: "requires-file-level-review",
    requirements: [
      "bounded shards",
      "standard variant only",
      "rating/time-control stratification",
      "missing clocks handled explicitly",
    ],
  },
  {
    id: "lichess-evals",
    label: "Lichess evaluations",
    url: "https://database.lichess.org/#evals",
    license: "source terms must be rechecked at acquisition",
    target: ["objective"],
    acquisition: "reference-only",
    checksum: null,
    rightsStatus: "requires-file-level-review",
    requirements: [
      "preserve engine/version/depth/nodes/perspective",
      "reanalyse critical labels with fixed Stockfish 19 baseline",
    ],
  },
  {
    id: "lichess-puzzles",
    label: "Lichess puzzles",
    url: "https://database.lichess.org/#puzzles",
    license: "CC0",
    target: ["teaching"],
    acquisition: "reference-only",
    checksum: null,
    rightsStatus: "requires-file-level-review",
    requirements: [
      "validate legal sequence",
      "puzzle rating/theme is teaching metadata, not engine-strength truth",
    ],
  },
  {
    id: "lichess-openings",
    label: "lichess-org/chess-openings",
    url: "https://github.com/lichess-org/chess-openings",
    license: "CC0",
    target: ["opening"],
    acquisition: "reference-only",
    checksum: null,
    rightsStatus: "requires-file-level-review",
    requirements: [
      "classification only; preparation claims require engine evidence",
    ],
  },
  {
    id: "stockfish-master-binpacks",
    label: "official-stockfish/master-binpacks",
    url: "https://huggingface.co/datasets/official-stockfish/master-binpacks",
    license: "ODbL catalogue",
    target: ["objective"],
    acquisition: "reference-only",
    checksum: null,
    rightsStatus: "requires-file-level-review",
    requirements: [
      "pin selected files",
      "bounded streaming",
      "inspect format/label compatibility",
    ],
  },
  {
    id: "stockfish-smallnet-binpacks",
    label: "official-stockfish/master-smallnet-binpacks",
    url: "https://huggingface.co/datasets/official-stockfish/master-smallnet-binpacks",
    license: "revalidate selected files",
    target: ["objective"],
    acquisition: "reference-only",
    checksum: null,
    rightsStatus: "requires-file-level-review",
    requirements: ["not a ready stronger Stockfish 19 Lite checkpoint"],
  },
  {
    id: "stockfish-fishtest-pgns",
    label: "official-stockfish/fishtest_pgns",
    url: "https://huggingface.co/datasets/official-stockfish/fishtest_pgns",
    license: "LGPL-3.0 dataset card",
    target: ["objective"],
    acquisition: "reference-only",
    checksum: null,
    rightsStatus: "requires-file-level-review",
    requirements: [
      "historic engines differ",
      "do not treat every comment as current Stockfish 19 truth",
    ],
  },
  {
    id: "lc0-selfplay",
    label: "Lc0 networks/self-play",
    url: "https://lczero.org/play/networks/",
    license: "run/checkpoint-specific",
    target: ["objective"],
    acquisition: "reference-only",
    checksum: null,
    rightsStatus: "requires-file-level-review",
    requirements: [
      "preserve policy/value labels",
      "no conversion to Stockfish centipawns without validation",
    ],
  },
  {
    id: "syzygy",
    label: "Syzygy-compatible solved positions",
    url: "https://official-stockfish.github.io/docs/stockfish-wiki/Advanced-topics.html",
    license: "selected table/source-specific",
    target: ["tablebase"],
    acquisition: "reference-only",
    checksum: null,
    rightsStatus: "requires-file-level-review",
    requirements: [
      "WDL/DTZ rules",
      "50-move/repetition/castling constraints",
      "no huge seven-piece bundle",
    ],
  },
  {
    id: "expert-reviewed",
    label: "Rights-cleared expert/master positions",
    url: "local://expert-reviewed",
    license: "licensed/public-domain/user-provided only",
    target: ["teaching", "objective"],
    acquisition: "reference-only",
    checksum: null,
    rightsStatus: "requires-file-level-review",
    requirements: [
      "human review must actually occur",
      "accepted alternatives recorded",
    ],
  },
  {
    id: "chessanvil-opt-in",
    label: "Opt-in ChessMettle decisions/training outcomes",
    url: "local://consented-evidence",
    license: "user-consented local evidence",
    target: ["human", "clock-risk", "learning-outcome"],
    acquisition: "local-opt-in",
    checksum: null,
    rightsStatus: "user-consent-required",
    requirements: [
      "no automatic upload",
      "actual outcomes only",
      "reasoning labels require reported traces or expert validation",
    ],
  },
];

export function sourceById(id: string): Phase45SourceEntry | null {
  return PHASE45_SOURCE_REGISTRY.find((source) => source.id === id) ?? null;
}

export function assertTargetsSeparated(targets: Phase45Target[]): void {
  if (
    targets.includes("objective") &&
    (targets.includes("human") ||
      targets.includes("teaching") ||
      targets.includes("clock-risk"))
  ) {
    throw new Error(
      "Objective, human, clock-risk and teaching labels must be stored as distinct targets; do not average labels.",
    );
  }
}
