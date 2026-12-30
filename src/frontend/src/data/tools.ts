export interface ToolDefinition {
  slug: string;
  name: string;
  summary: string;
  description: string;
}

export const TOOLS: ToolDefinition[] = [
  {
    slug: "elo-calculator",
    name: "Elo calculator",
    summary: "Estimate expected score and rating change for a single game.",
    description:
      "Uses the standard Elo expectation curve and a configurable K-factor. Enter your rating, the opponent’s rating and the result to see the expected score and the rating change. Planning tool only — not an official federation rating service.",
  },
  {
    slug: "rating-change-calculator",
    name: "Rating change calculator",
    summary:
      "Estimate rating movement across several games against different opponents.",
    description:
      "Enter opponent ratings and results to estimate the cumulative change from the standard Elo formula with one K-factor.",
  },
  {
    slug: "performance-rating",
    name: "Performance rating estimator",
    summary: "Estimate a rating implied by a score against a field.",
    description:
      "Uses the inverse logistic Elo curve with average opposition rating. Extreme 0% and 100% scores are clipped because a finite performance rating cannot represent them exactly.",
  },
  {
    slug: "pgn-viewer",
    name: "PGN viewer",
    summary: "Inspect headers and move text from a PGN game.",
    description:
      "Paste a PGN to inspect its tags and move sequence before sending it to the full Stockfish analysis board.",
  },
  {
    slug: "pgn-editor",
    name: "PGN editor",
    summary:
      "Edit PGN headers and moves, then validate the game.",
    description:
      "A lightweight browser editor for game tags and movetext. Paste or type a PGN, fix headers, and check that the moves replay cleanly before sending the game to Stockfish analysis. Validation uses the same chess rules engine as the rest of ChessMettle.",
  },
  {
    slug: "fen-viewer",
    name: "FEN viewer",
    summary: "Inspect a FEN position and its state fields.",
    description:
      "Read side to move, castling rights, en-passant target, clocks and piece count from a Forsyth-Edwards Notation string.",
  },
  {
    slug: "fen-editor",
    name: "FEN editor",
    summary: "Adjust common FEN state fields and copy the normalized result.",
    description:
      "Edit side to move, castling rights, en-passant square and move clocks while preserving the board placement from a valid FEN.",
  },
  {
    slug: "opening-finder",
    name: "Opening finder",
    summary: "Identify the opening from a sequence of moves.",
    description:
      "Enter coordinate moves such as e2e4 c7c5 g1f3. ChessMettle compares the sequence with its curated opening lines and shows the matching family plus key plans. Useful for reviewing your own games or building a repertoire.",
  },
  {
    slug: "position-analyzer",
    name: "Position analyzer",
    summary: "Run a quick Stockfish evaluation on a FEN position.",
    description:
      "Load a FEN, inspect the board, and ask the same browser-side Stockfish engine used elsewhere in ChessMettle for an evaluation and principal variation.",
  },
  {
    slug: "chess-clock",
    name: "Chess clock",
    summary: "A simple two-player browser chess clock.",
    description:
      "Run a local two-sided clock for casual over-the-board practice. The timer stays on this device and does not affect ChessMettle ratings.",
  },

  {
    slug: "fen-validator",
    name: "FEN validator",
    summary:
      "Check FEN structure, kings, ranks and state fields before using a position.",
    description:
      "Validates Forsyth-Edwards Notation more strictly than a simple parser and explains common structural problems.",
  },
  {
    slug: "pgn-validator",
    name: "PGN validator",
    summary: "Replay PGN movetext through ChessMettle's legal move engine.",
    description:
      "Paste a PGN and verify that its SAN move sequence can be replayed legally by the same rules engine used in analysis.",
  },
  {
    slug: "pgn-cleaner",
    name: "PGN cleaner",
    summary:
      "Strip comments, side variations and NAG noise into a compact main-line PGN.",
    description:
      "Creates a clean main-line copy for study while preserving the parsed tag roster and legal SAN sequence.",
  },
  {
    slug: "pgn-to-fen",
    name: "PGN to FEN converter",
    summary: "Turn a PGN game into a FEN position at any point.",
    description:
      "Paste a PGN, step to the desired ply, and export the resulting FEN. Ideal for creating study positions, loading into the position analyzer, or sharing a specific moment from a game.",
  },
  {
    slug: "move-sequence-visualizer",
    name: "Move sequence visualizer",
    summary:
      "Replay coordinate moves on a board and step through the resulting positions.",
    description:
      "Enter UCI-style moves such as e2e4 e7e5 g1f3 and inspect the legal position reached after each move.",
  },
  {
    slug: "material-calculator",
    name: "Chess material calculator",
    summary: "Count pieces and compare standard pawn-unit material from a FEN.",
    description:
      "Summarizes White and Black material using transparent pawn-unit values. Positional compensation is deliberately not converted into a fake number.",
  },
  {
    slug: "coordinate-trainer",
    name: "Chess coordinates trainer",
    summary:
      "Practice naming board squares quickly from file and rank prompts.",
    description:
      "A lightweight local drill for board vision. No score leaves the browser unless future account sync is explicitly enabled.",
  },
  {
    slug: "notation-trainer",
    name: "Chess notation trainer",
    summary: "Practice common algebraic notation symbols and move meanings.",
    description:
      "Short interactive questions cover captures, checks, mate, castling and promotion without pretending to replace full game notation study.",
  },
  {
    slug: "pawn-structure-identifier",
    name: "Pawn structure identifier",
    summary:
      "Identify the structural family, open files, pawn islands and common structural features from a FEN.",
    description:
      "Paste a legal FEN and ChessMettle's deterministic structure engine reports the pawn family, open and semi-open files, isolated and doubled pawns, passed pawns, weak squares and transformation signals.",
  },
  {
    slug: "endgame-type-identifier",
    name: "Endgame type identifier",
    summary:
      "Classify the material shape of an endgame from a FEN and point to relevant study concepts.",
    description:
      "Counts remaining queens, rooks, bishops, knights and pawns to describe the endgame family without pretending that material class alone determines the result.",
  },
  {
    slug: "position-complexity-estimator",
    name: "Chess position complexity estimator",
    summary:
      "Estimate structural and forcing complexity from transparent board features.",
    description:
      "Uses open files, weak squares, passed pawns, outposts and ChessMettle's deterministic forcing-density signal to produce an inspectable complexity estimate rather than an opaque score.",
  },
  {
    slug: "position-dna-inspector",
    name: "Position DNA inspector",
    summary:
      "Inspect the deterministic fingerprint ChessMettle uses for structural position similarity.",
    description:
      "Shows phase, material signature, pawn-file skeletons, king zones, structural family and open-file features used by ChessMettle's local Position DNA system.",
  },
  {
    slug: "passed-pawn-analyzer",
    name: "Passed pawn analyzer",
    summary:
      "Find passed pawns, pawn islands and files where pawn races may become important.",
    description:
      "Analyzes a FEN with ChessMettle's local structure engine and lists detected passed pawns for both sides together with related structural signals.",
  },
];

export function getTool(slug: string): ToolDefinition | undefined {
  return TOOLS.find((tool) => tool.slug === slug);
}
