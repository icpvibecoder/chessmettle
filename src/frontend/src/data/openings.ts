export interface OpeningLine {
  name: string;
  moves: string[];
  note: string;
}

export interface OpeningDefinition {
  slug: string;
  name: string;
  eco: string;
  summary: string;
  mainLine: OpeningLine;
  variations: OpeningLine[];
  plansWhite: string[];
  plansBlack: string[];
  mistakes: string[];
  motifs: string[];
}

export const OPENINGS: OpeningDefinition[] = [
  {
    slug: "sicilian-defense",
    name: "Sicilian Defense",
    eco: "B20–B99",
    summary:
      "Black answers 1.e4 with ...c5, fighting for d4 from the flank and creating an asymmetrical game.",
    mainLine: {
      name: "Open Sicilian",
      moves: ["e2e4", "c7c5", "g1f3", "d7d6", "d2d4", "c5d4", "f3d4"],
      note: "White opens the center; Black accepts structural imbalance for active counterplay.",
    },
    variations: [
      {
        name: "Najdorf setup",
        moves: [
          "e2e4",
          "c7c5",
          "g1f3",
          "d7d6",
          "d2d4",
          "c5d4",
          "f3d4",
          "g8f6",
          "b1c3",
          "a7a6",
        ],
        note: "...a6 controls b5 and prepares flexible queenside play.",
      },
    ],
    plansWhite: [
      "Use the lead in development before Black completes coordination.",
      "Watch d5 and the kingside for tactical breaks.",
    ],
    plansBlack: [
      "Counterattack on the c-file and queenside.",
      "Time ...d5 or ...e5 carefully.",
    ],
    mistakes: [
      "Launching a wing attack before completing development.",
      "Ignoring central breaks while chasing material.",
    ],
    motifs: ["d5 break", "c-file pressure", "opposite-wing attacks"],
  },
  {
    slug: "french-defense",
    name: "French Defense",
    eco: "C00–C19",
    summary:
      "After 1.e4 e6, Black builds a resilient center and prepares ...d5.",
    mainLine: {
      name: "Classical structure",
      moves: ["e2e4", "e7e6", "d2d4", "d7d5", "b1c3"],
      note: "The central pawn chain defines plans for both sides.",
    },
    variations: [
      {
        name: "Advance",
        moves: ["e2e4", "e7e6", "d2d4", "d7d5", "e4e5"],
        note: "White gains space; Black attacks the pawn chain with ...c5.",
      },
    ],
    plansWhite: [
      "Use the space advantage to prepare kingside play.",
      "Support d4 and watch the c-file.",
    ],
    plansBlack: [
      "Attack d4 with ...c5.",
      "Free the light-squared bishop at the right moment.",
    ],
    mistakes: [
      "Closing the center without a plan for the blocked bishop.",
      "Neglecting the d4 pressure point.",
    ],
    motifs: ["pawn-chain attack", "...c5 break", "kingside space"],
  },
  {
    slug: "caro-kann",
    name: "Caro-Kann Defense",
    eco: "B10–B19",
    summary:
      "Black supports ...d5 with ...c6, aiming for a sound center and a usable light-squared bishop.",
    mainLine: {
      name: "Classical",
      moves: ["e2e4", "c7c6", "d2d4", "d7d5", "b1c3", "d5e4", "c3e4"],
      note: "Black concedes some space but targets a durable structure.",
    },
    variations: [
      {
        name: "Advance",
        moves: ["e2e4", "c7c6", "d2d4", "d7d5", "e4e5"],
        note: "White takes space; Black challenges it with ...c5 or ...Bf5.",
      },
    ],
    plansWhite: [
      "Use space to improve pieces before forcing tactics.",
      "Keep pressure on e6 and the kingside.",
    ],
    plansBlack: [
      "Develop the bishop before ...e6 when possible.",
      "Challenge the center with ...c5.",
    ],
    mistakes: [
      "Blocking the c8 bishop too early.",
      "Allowing White to build without counterplay.",
    ],
    motifs: ["...c5 break", "minor-piece exchanges", "endgame structure"],
  },
  {
    slug: "ruy-lopez",
    name: "Ruy Lopez",
    eco: "C60–C99",
    summary:
      "White pressures the knight on c6 after 1.e4 e5 2.Nf3 Nc6 3.Bb5, building long-term pressure on the center.",
    mainLine: {
      name: "Main position",
      moves: ["e2e4", "e7e5", "g1f3", "b8c6", "f1b5"],
      note: "Bb5 increases pressure on e5 indirectly.",
    },
    variations: [
      {
        name: "Morphy Defense",
        moves: ["e2e4", "e7e5", "g1f3", "b8c6", "f1b5", "a7a6", "b5a4"],
        note: "...a6 asks the bishop to decide without solving the e5 pressure.",
      },
    ],
    plansWhite: [
      "Castle and prepare c3/d4.",
      "Keep pressure on e5 while improving every piece.",
    ],
    plansBlack: [
      "Gain queenside space with ...a6 and ...b5.",
      "Prepare ...d6 and ...O-O before central action.",
    ],
    mistakes: [
      "Winning the c6 knight without calculating the e5 pawn consequence.",
      "Starting tactics before castling.",
    ],
    motifs: ["e5 pressure", "c3-d4 center", "queenside expansion"],
  },
  {
    slug: "italian-game",
    name: "Italian Game",
    eco: "C50–C59",
    summary:
      "White develops rapidly with Bc4 and targets f7 while keeping flexible central options.",
    mainLine: {
      name: "Italian setup",
      moves: ["e2e4", "e7e5", "g1f3", "b8c6", "f1c4"],
      note: "Simple development creates immediate pressure on f7.",
    },
    variations: [
      {
        name: "Giuoco Piano",
        moves: ["e2e4", "e7e5", "g1f3", "b8c6", "f1c4", "f8c5", "c2c3"],
        note: "White prepares d4 while preserving a stable center.",
      },
    ],
    plansWhite: [
      "Castle early and prepare d4.",
      "Use c3 to support a central expansion.",
    ],
    plansBlack: [
      "Complete development before chasing the bishop.",
      "Meet d4 with accurate central play.",
    ],
    mistakes: [
      "Early queen attacks on f7 without enough pieces.",
      "Ignoring development to grab pawns.",
    ],
    motifs: ["f7 pressure", "d4 break", "kingside development"],
  },
  {
    slug: "queens-gambit",
    name: "Queen’s Gambit",
    eco: "D06–D69",
    summary:
      "With 1.d4 d5 2.c4, White challenges Black's central pawn and seeks lasting space.",
    mainLine: {
      name: "Queen's Gambit",
      moves: ["d2d4", "d7d5", "c2c4"],
      note: "The c-pawn attacks d5 and invites Black to define the center.",
    },
    variations: [
      {
        name: "Declined",
        moves: ["d2d4", "d7d5", "c2c4", "e7e6", "b1c3", "g8f6"],
        note: "Black supports d5 and develops naturally.",
      },
    ],
    plansWhite: [
      "Pressure d5 and use the c-file.",
      "Develop before trying to win back a gambit pawn.",
    ],
    plansBlack: [
      "Complete development and prepare ...c5.",
      "Avoid passively defending d5 forever.",
    ],
    mistakes: [
      "Trying to hold c4 material at any cost.",
      "Blocking development with premature pawn moves.",
    ],
    motifs: ["minority attack", "c-file", "isolated queen's pawn"],
  },
  {
    slug: "london-system",
    name: "London System",
    eco: "D02",
    summary:
      "White develops the dark-squared bishop early and builds a stable d4-e3-c3 structure.",
    mainLine: {
      name: "Core setup",
      moves: ["d2d4", "d7d5", "c1f4", "g8f6", "g1f3", "e7e6", "e2e3"],
      note: "The bishop leaves the pawn chain before e3 closes it in.",
    },
    variations: [
      {
        name: "Natural development",
        moves: ["d2d4", "d7d5", "c1f4", "g8f6", "g1f3", "e7e6", "e2e3", "f8d6"],
        note: "Black challenges the London bishop and prepares castling.",
      },
    ],
    plansWhite: [
      "Complete development, then choose c4 or e4 breaks.",
      "Use Ne5 when the center supports it.",
    ],
    plansBlack: [
      "Challenge the center with ...c5.",
      "Avoid giving White a free kingside setup.",
    ],
    mistakes: [
      "Playing the setup mechanically regardless of Black's moves.",
      "Attacking before the queenside is developed.",
    ],
    motifs: ["Ne5 outpost", "e4 break", "kingside attack"],
  },
  {
    slug: "kings-indian-defense",
    name: "King’s Indian Defense",
    eco: "E60–E99",
    summary:
      "Black allows White space in the center, then attacks it with ...e5 or ...c5 and dynamic piece play.",
    mainLine: {
      name: "Classical setup",
      moves: ["d2d4", "g8f6", "c2c4", "g7g6", "b1c3", "f8g7", "e2e4", "d7d6"],
      note: "Black prepares castling and a direct challenge to White's center.",
    },
    variations: [
      {
        name: "Classical development",
        moves: [
          "d2d4",
          "g8f6",
          "c2c4",
          "g7g6",
          "b1c3",
          "f8g7",
          "e2e4",
          "d7d6",
          "g1f3",
          "e8g8",
        ],
        note: "Both sides finish development before the central break.",
      },
    ],
    plansWhite: [
      "Use the space advantage on the queenside.",
      "Decide whether to close or open the center based on ...e5.",
    ],
    plansBlack: [
      "Prepare ...e5 and kingside activity.",
      "Counterattack instead of defending passively.",
    ],
    mistakes: [
      "Attacking the king before the center is fixed.",
      "Allowing White to expand without a break.",
    ],
    motifs: ["...e5 break", "kingside pawn storm", "queenside space"],
  },
  {
    slug: "nimzo-indian",
    name: "Nimzo-Indian Defense",
    eco: "E20–E59",
    summary:
      "Black pins the c3 knight with ...Bb4 and fights for the center through piece pressure rather than immediate occupation.",
    mainLine: {
      name: "Nimzo setup",
      moves: ["d2d4", "g8f6", "c2c4", "e7e6", "b1c3", "f8b4"],
      note: "The pin increases Black's influence over e4.",
    },
    variations: [
      {
        name: "Classical",
        moves: ["d2d4", "g8f6", "c2c4", "e7e6", "b1c3", "f8b4", "d1c2"],
        note: "White protects c3 and prepares e4 without accepting structural damage immediately.",
      },
    ],
    plansWhite: [
      "Build the center while deciding how much structure to concede.",
      "Use the bishop pair if Black exchanges on c3.",
    ],
    plansBlack: [
      "Pressure c3/e4.",
      "Use ...c5 or ...d5 to challenge the center.",
    ],
    mistakes: [
      "Giving up the bishop pair without a structural reason.",
      "Ignoring White's central expansion.",
    ],
    motifs: ["pin on c3", "bishop pair", "doubled c-pawns"],
  },
  {
    slug: "english-opening",
    name: "English Opening",
    eco: "A10–A39",
    summary:
      "White begins with 1.c4, controlling d5 from the flank and keeping several central structures available.",
    mainLine: {
      name: "English start",
      moves: ["c2c4", "e7e5", "b1c3", "g8f6"],
      note: "The position can transpose into many strategic systems.",
    },
    variations: [
      {
        name: "Four Knights",
        moves: ["c2c4", "e7e5", "b1c3", "g8f6", "g1f3", "b8c6"],
        note: "Both sides develop naturally while keeping the center flexible.",
      },
    ],
    plansWhite: [
      "Control d5 and choose the right central break.",
      "Use the g2 bishop in many setups.",
    ],
    plansBlack: [
      "Occupy or control d4/d5.",
      "Avoid drifting into a passive reversed-Sicilian structure.",
    ],
    mistakes: [
      "Treating 1.c4 as a setup with no central plan.",
      "Delaying development for too many flank pawn moves.",
    ],
    motifs: ["d5 control", "reversed Sicilian", "queenside space"],
  },
  {
    slug: "scandinavian-defense",
    name: "Scandinavian Defense",
    eco: "B01",
    summary:
      "Black immediately challenges e4 with 1...d5, accepting early queen activity in exchange for a direct central confrontation.",
    mainLine: {
      name: "Main line",
      moves: ["e2e4", "d7d5", "e4d5", "d8d5", "b1c3"],
      note: "White gains time by developing with an attack on the queen.",
    },
    variations: [
      {
        name: "Qa5 retreat",
        moves: ["e2e4", "d7d5", "e4d5", "d8d5", "b1c3", "d5a5"],
        note: "The queen stays active while stepping out of the knight's attack.",
      },
    ],
    plansWhite: [
      "Develop with tempo and use the lead in activity.",
      "Occupy the center before Black catches up.",
    ],
    plansBlack: [
      "Avoid repeated queen moves.",
      "Complete development quickly after recovering the pawn.",
    ],
    mistakes: [
      "Chasing the queen with pawn moves that neglect development.",
      "Black spending too many tempi with the queen.",
    ],
    motifs: ["development with tempo", "central lead", "queen exposure"],
  },
  {
    slug: "pirc-defense",
    name: "Pirc Defense",
    eco: "B07–B09",
    summary:
      "Black lets White build a broad center and prepares to undermine it with piece pressure and pawn breaks.",
    mainLine: {
      name: "Pirc setup",
      moves: ["e2e4", "d7d6", "d2d4", "g8f6", "b1c3", "g7g6"],
      note: "Black develops flexibly before choosing ...e5 or ...c5.",
    },
    variations: [
      {
        name: "Classical",
        moves: ["e2e4", "d7d6", "d2d4", "g8f6", "b1c3", "g7g6", "g1f3", "f8g7"],
        note: "Both sides develop with the central tension intact.",
      },
    ],
    plansWhite: [
      "Use the space advantage without overextending.",
      "Choose a kingside setup that matches Black's break.",
    ],
    plansBlack: [
      "Attack the center with ...e5 or ...c5.",
      "Use the g7 bishop as a long-range piece.",
    ],
    mistakes: [
      "White pushing every pawn before development.",
      "Black delaying the central break too long.",
    ],
    motifs: ["center undermining", "fianchetto pressure", "...e5 break"],
  },
  {
    slug: "dutch-defense",
    name: "Dutch Defense",
    eco: "A80–A99",
    summary:
      "Black answers 1.d4 with ...f5, claiming e4 and accepting kingside looseness for active play.",
    mainLine: {
      name: "Dutch start",
      moves: ["d2d4", "f7f5", "g2g3", "g8f6", "f1g2"],
      note: "White targets the dark squares while Black builds kingside activity.",
    },
    variations: [
      {
        name: "Leningrad idea",
        moves: ["d2d4", "f7f5", "g2g3", "g8f6", "f1g2", "g7g6"],
        note: "Black plans ...Bg7 and dynamic central play.",
      },
    ],
    plansWhite: [
      "Pressure e4 and the weakened dark squares.",
      "Open the center when Black's king is vulnerable.",
    ],
    plansBlack: [
      "Use ...e5 or ...d6-e5 to support kingside play.",
      "Develop rapidly before attacking.",
    ],
    mistakes: [
      "Weakening the king further without concrete gain.",
      "White attacking f5 before completing development.",
    ],
    motifs: ["e4 control", "kingside space", "dark-square weaknesses"],
  },
];

export function getOpening(slug: string): OpeningDefinition | undefined {
  return OPENINGS.find((opening) => opening.slug === slug);
}
