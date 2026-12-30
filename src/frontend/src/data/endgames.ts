export interface EndgameDefinition {
  slug: string;
  name: string;
  summary: string;
  fen: string;
  goal: string;
  solution: string[];
  /** Independently verified equivalent solution lines accepted by the trainer. */
  alternativeSolutions?: string[][];
  /** C5.3 assessment contract. */
  intent?:
    | "guided-line"
    | "any-winning-move"
    | "force-mate"
    | "hold-draw"
    | "demonstrate-technique"
    | "practice-only";
  principles: string[];
}

export const ENDGAMES: EndgameDefinition[] = [
  {
    slug: "king-pawn-vs-king",
    name: "King and Pawn vs King",
    summary:
      "The basic pawn ending teaches king activity, opposition and promotion races.",
    fen: "8/8/8/4k3/4P3/4K3/8/8 w - - 0 1",
    goal: "Improve the king before pushing the pawn.",
    solution: ["e3d3"],
    alternativeSolutions: [["e3f3"]],
    intent: "practice-only",
    principles: [
      "The king belongs in front of the pawn when possible.",
      "Do not push automatically; king position decides whether the pawn can advance.",
    ],
  },
  {
    slug: "opposition",
    name: "Opposition",
    summary:
      "Opposition is the geometry of forcing the enemy king to yield a critical square.",
    fen: "8/8/4k3/8/8/4K3/4P3/8 w - - 0 1",
    goal: "Step into direct opposition while keeping a real pawn-ending objective on the board.",
    solution: ["e3e4"],
    alternativeSolutions: [["e3d4"], ["e3f4"]],
    intent: "practice-only",
    principles: [
      "Keep one square between the kings along a rank or file.",
      "The side not required to move often controls the entry route.",
    ],
  },
  {
    slug: "key-squares",
    name: "Key Squares",
    summary:
      "A pawn can often promote if its king reaches one of the critical squares in front of it.",
    fen: "8/8/4k3/8/4P3/3K4/8/8 w - - 0 1",
    goal: "Move the king toward the key squares.",
    solution: ["d3d4"],
    intent: "practice-only",
    principles: [
      "For a fourth-rank pawn, the key squares are generally two ranks ahead.",
      "Use the king as the active piece; the pawn is often safest behind it.",
    ],
  },
  {
    slug: "rook-vs-king",
    name: "Rook vs King",
    summary:
      "The rook and king coordinate to shrink the defending king's box before delivering mate.",
    fen: "8/8/8/4k3/8/8/4K3/R7 w - - 0 1",
    goal: "Cut the king off with the rook.",
    solution: ["a1a5"],
    principles: [
      "Use the rook to make a barrier.",
      "Bring your king closer before giving checks from the wrong distance.",
    ],
  },
  {
    slug: "queen-vs-king",
    name: "Queen vs King",
    summary:
      "The queen restricts the king quickly, but your own king must join before mate.",
    fen: "8/8/8/4k3/8/8/Q3K3/8 w - - 0 1",
    goal: "Reduce the king's space without stalemating it.",
    solution: ["a2a5"],
    principles: [
      "Use knight-distance geometry to box the king.",
      "Bring the king in before taking away the final square.",
    ],
  },
  {
    slug: "lucena-position",
    name: "Lucena Position",
    summary:
      "The Lucena is the essential winning rook-and-pawn technique: build a bridge to shield the king from checks.",
    fen: "1K1k4/1P6/8/8/8/8/r7/2R5 w - - 0 1",
    goal: "Drive the defending king away, then lift the rook to the fourth rank to prepare the bridge.",
    solution: ["c1c8", "d8e7", "c8c4"],
    intent: "demonstrate-technique",
    principles: [
      "Place the rook on the fourth rank to block checks later.",
      "Keep the enemy king cut off from the pawn.",
    ],
  },
  {
    slug: "philidor-position",
    name: "Philidor Position",
    summary:
      "The Philidor is a core defensive rook-ending setup that keeps the attacking king off the sixth rank.",
    fen: "8/4k3/r7/4PK2/8/8/8/4R3 b - - 0 1",
    goal: "Hold the third rank from the defender's side; do not abandon the barrier before the pawn advances.",
    solution: ["a6c6"],
    intent: "demonstrate-technique",
    principles: [
      "Hold the third rank while the enemy king has not advanced.",
      "Once the pawn moves, check from behind when possible.",
    ],
  },
  {
    slug: "rook-pawn-endings",
    name: "Rook and Pawn Endings",
    summary:
      "Activity matters more than material counting in many rook endings.",
    fen: "r7/5pk1/6p1/8/4P3/6P1/5PK1/3R4 w - - 0 1",
    goal: "Activate the rook behind the pawn structure.",
    solution: ["d1d7"],
    principles: [
      "Rooks belong behind passed pawns, yours or theirs.",
      "An active rook often saves an otherwise unpleasant ending.",
    ],
  },
  {
    slug: "basic-mating-patterns",
    name: "Basic Mating Patterns",
    summary:
      "Pattern recognition makes simple winning positions automatic and prevents accidental stalemate.",
    fen: "7k/8/6K1/8/8/8/8/6R1 w - - 0 1",
    goal: "Use the rook to force the lone king into a mating net, then finish with king support.",
    solution: ["g1a1", "h8g8", "a1a8"],
    alternativeSolutions: [
      ["g1b1", "h8g8", "b1b8"],
      ["g1c1", "h8g8", "c1c8"],
      ["g1d1", "h8g8", "d1d8"],
      ["g1e1", "h8g8", "e1e8"],
    ],
    intent: "force-mate",
    principles: [
      "Cut off ranks or files with the rook.",
      "Use your king to take the final escape squares.",
    ],
  },
];

export function getEndgame(slug: string): EndgameDefinition | undefined {
  return ENDGAMES.find((item) => item.slug === slug);
}
