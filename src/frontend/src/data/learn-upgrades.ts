export interface LearnUpgrade {
  slug: string;
  section: { heading: string; body: string };
  practiceHref: string;
}
export const LEARN_UPGRADES: LearnUpgrade[] = [
  {
    slug: "how-castling-works",
    section: {
      heading: "Pre-move checklist",
      body: "Before castling, verify four things in order: the king has not moved, the chosen rook has not moved, the squares between them are empty, and the king is not in check and will not cross or land on an attacked square. Checking them in this order prevents most rules mistakes.",
    },
    practiceHref: "/play/computer",
  },
  {
    slug: "what-is-stalemate",
    section: {
      heading: "Conversion habit",
      body: "When you are winning with a large material advantage, do not ask only whether your move attacks the king. Ask whether the defending side will still have a legal move if you are not giving check. That one habit prevents many accidental stalemates.",
    },
    practiceHref: "/endgames",
  },
  {
    slug: "chess-board-setup",
    section: {
      heading: "Fast board check",
      body: "Use three landmarks: a light square at each player’s right hand, queens on their own colours, and kings facing on the e-file. If all three are correct, the remaining back-rank pieces follow naturally.",
    },
    practiceHref: "/tools/fen-viewer",
  },
  {
    slug: "chess-notation-basics",
    section: {
      heading: "Read notation as instructions",
      body: "Parse a move from left to right: piece, optional origin clue, capture marker, destination, promotion and then check or mate. Reading every symbol in order makes dense PGN much easier to follow.",
    },
    practiceHref: "/tools/notation-trainer",
  },
  {
    slug: "what-is-a-fork-in-chess",
    section: {
      heading: "Training cue",
      body: "Before every tactical move, scan the squares from which one piece would attack two loose or high-value targets. Knights deserve special attention because their attacks cannot be blocked.",
    },
    practiceHref: "/tactics/forks",
  },
  {
    slug: "what-is-a-pin-in-chess",
    section: {
      heading: "Pinned is not frozen",
      body: "An absolute pin to the king forbids moving the pinned piece if that move leaves the king in check. A relative pin is only a material warning. Recalculate relative pins instead of assuming the piece cannot move.",
    },
    practiceHref: "/tactics/pins",
  },
  {
    slug: "king-and-pawn-opposition",
    section: {
      heading: "Side-to-move test",
      body: "Place the kings with one square between them and switch only the side to move. The result can change immediately. That experiment is the quickest way to understand why opposition is about tempo rather than the geometric shape alone.",
    },
    practiceHref: "/endgames/opposition",
  },
  {
    slug: "what-is-en-passant",
    section: {
      heading: "One-move window",
      body: "After the two-square pawn advance, decide immediately whether en passant matters. If you play any other move first, the right disappears even if the pawns remain side by side.",
    },
    practiceHref: "/play/computer",
  },
  {
    slug: "pawn-promotion-rules",
    section: {
      heading: "Do not auto-queen",
      body: "Queen promotion is usually best, but check knight promotions for forcing checks and forks, and rook or bishop promotions when a queen would cause stalemate. Promotion is a choice made as part of the pawn move.",
    },
    practiceHref: "/chess-terms/underpromotion",
  },
  {
    slug: "check-vs-checkmate",
    section: {
      heading: "Three-answer scan",
      body: "When checked, search the same three categories every time: move the king, capture the checking piece, or block the line. Knight checks cannot be blocked, which immediately narrows the calculation.",
    },
    practiceHref: "/puzzles",
  },
  {
    slug: "threefold-repetition",
    section: {
      heading: "Position, not picture",
      body: "Two board diagrams can look identical while counting as different positions because castling rights, side to move or a legal en-passant capture changed. Repetition is a state question, not only a piece-placement question.",
    },
    practiceHref: "/analysis",
  },
  {
    slug: "what-is-a-skewer-in-chess",
    section: {
      heading: "Front target first",
      body: "A skewer works because the valuable front piece is forced to move, exposing the target behind it. Checks are especially effective because they make the first move compulsory.",
    },
    practiceHref: "/tactics/skewers",
  },
  {
    slug: "what-is-a-discovered-attack",
    section: {
      heading: "Look through your own pieces",
      body: "When one of your pieces blocks your rook, bishop or queen, ask what would become attacked if that blocker moved with tempo. The best discovered attacks often create two threats at once.",
    },
    practiceHref: "/tactics/discovered-attacks",
  },
  {
    slug: "back-rank-mate",
    section: {
      heading: "Create luft before it is urgent",
      body: "A single flight square can neutralize an entire back-rank tactic. The useful defensive question is whether making luft costs a tempo you can afford before the opponent’s heavy pieces become active.",
    },
    practiceHref: "/tactics/back-rank-mates",
  },
  {
    slug: "what-is-a-passed-pawn",
    section: {
      heading: "Passed does not mean fast",
      body: "A passed pawn has no opposing pawn that can stop it on its file or adjacent files, but pieces can still blockade or attack it. Support the passer with king and rook activity before pushing automatically.",
    },
    practiceHref: "/endgames/rook-pawn-endings",
  },
  {
    slug: "isolated-pawn",
    section: {
      heading: "Static weakness, dynamic squares",
      body: "An isolated pawn cannot be defended by another pawn, but it may give open files, central space and active piece squares. Judge the position by both the long-term weakness and the short-term activity it creates.",
    },
    practiceHref: "/games/queens-gambit-development-model",
  },
  {
    slug: "king-safety",
    section: {
      heading: "Count open lines, not only pawns",
      body: "A king with three pawns can still be unsafe if files and diagonals point toward it. Before launching an attack elsewhere, scan checks, captures and line openings around your own king.",
    },
    practiceHref: "/tactics/mating-nets",
  },
  {
    slug: "piece-development",
    section: {
      heading: "Development needs a destination",
      body: "Bringing a piece off the back rank is not automatically useful. Develop toward squares that influence the center, support a pawn break, defend the king or create a concrete threat.",
    },
    practiceHref: "/openings",
  },
  {
    slug: "center-control",
    section: {
      heading: "Control can be indirect",
      body: "A piece or flank pawn can influence the center without occupying it. English and hypermodern openings make this visible: pressure on d5 or e4 can matter as much as placing a pawn there.",
    },
    practiceHref: "/openings/english-opening",
  },
  {
    slug: "candidate-moves",
    section: {
      heading: "Forcing moves first, not only",
      body: "Checks, captures and threats are efficient candidates, but a quiet move can be strongest when no forcing line works. Use the forcing-move scan to organize calculation, not to ban positional moves.",
    },
    practiceHref: "/analysis",
  },
];
export function getLearnUpgrade(slug: string) {
  return LEARN_UPGRADES.find((item) => item.slug === slug);
}
