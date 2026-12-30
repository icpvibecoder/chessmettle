export interface OpeningVariation {
  familySlug: string;
  slug: string;
  name: string;
  eco: string;
  summary: string;
  moves: string[];
  pawnStructure: string;
  plansWhite: string[];
  plansBlack: string[];
  mistakes: string[];
  motifs: string[];
}

export const OPENING_VARIATIONS: OpeningVariation[] = [
  {
    familySlug: "sicilian-defense",
    slug: "najdorf",
    name: "Najdorf Variation",
    eco: "B90",
    summary:
      "Black uses ...a6 to control b5 and prepare flexible queenside expansion.",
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
    pawnStructure: "Flexible Sicilian center with open c-file pressure",
    plansWhite: [
      "Develop quickly and use d5 or kingside space before Black finishes coordination.",
      "Finish development before launching a wing attack.",
    ],
    plansBlack: [
      "Prepare ...e5 or ...e6, pressure c-file squares, and time ...b5.",
      "Use forcing central breaks only when piece coordination supports them.",
    ],
    mistakes: [
      "Playing the variation by memory after the position has changed.",
      "Ignoring the opponent’s central break while chasing a side target.",
    ],
    motifs: ["d5 break", "c-file pressure", "opposite-wing attacks"],
  },
  {
    familySlug: "sicilian-defense",
    slug: "dragon",
    name: "Dragon Variation",
    eco: "B70",
    summary:
      "Black fianchettos the dark-squared bishop and aims it at the long diagonal.",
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
      "g7g6",
    ],
    pawnStructure: "Open Sicilian with a kingside fianchetto",
    plansWhite: [
      "Use development and control of d5; aggressive setups often depend on opposite-side castling.",
      "Finish development before launching a wing attack.",
    ],
    plansBlack: [
      "Complete ...Bg7 and ...O-O, then strike on the c-file or center.",
      "Use forcing central breaks only when piece coordination supports them.",
    ],
    mistakes: [
      "Playing the variation by memory after the position has changed.",
      "Ignoring the opponent’s central break while chasing a side target.",
    ],
    motifs: ["fianchetto pressure", "d5 control", "exchange sacrifice"],
  },
  {
    familySlug: "french-defense",
    slug: "advance",
    name: "French Advance",
    eco: "C02",
    summary:
      "White closes the center with e5 and gains space while Black attacks the pawn chain.",
    moves: [
      "e2e4",
      "e7e6",
      "d2d4",
      "d7d5",
      "e4e5",
      "c7c5",
      "c2c3",
      "b8c6",
      "g1f3",
    ],
    pawnStructure: "Locked pawn chain pointing toward the kingside",
    plansWhite: [
      "Support d4 and use the space advantage without letting the base of the chain collapse.",
      "Finish development before launching a wing attack.",
    ],
    plansBlack: [
      "Attack d4 with ...c5 and later ...f6; free the c8 bishop at the right moment.",
      "Use forcing central breaks only when piece coordination supports them.",
    ],
    mistakes: [
      "Playing the variation by memory after the position has changed.",
      "Ignoring the opponent’s central break while chasing a side target.",
    ],
    motifs: ["pawn-chain attack", "...c5 break", "kingside space"],
  },
  {
    familySlug: "french-defense",
    slug: "exchange",
    name: "French Exchange",
    eco: "C01",
    summary:
      "White exchanges on d5, producing a symmetrical structure where development and piece activity matter.",
    moves: ["e2e4", "e7e6", "d2d4", "d7d5", "e4d5", "e6d5", "g1f3"],
    pawnStructure: "Symmetrical central pawn structure",
    plansWhite: [
      "Create imbalances through piece placement, files and timely c4.",
      "Finish development before launching a wing attack.",
    ],
    plansBlack: [
      "Develop actively rather than copying moves mechanically.",
      "Use forcing central breaks only when piece coordination supports them.",
    ],
    mistakes: [
      "Playing the variation by memory after the position has changed.",
      "Ignoring the opponent’s central break while chasing a side target.",
    ],
    motifs: ["open files", "isolated pawn possibilities", "piece activity"],
  },
  {
    familySlug: "caro-kann",
    slug: "advance",
    name: "Caro-Kann Advance",
    eco: "B12",
    summary:
      "White gains space with e5; Black challenges the center while keeping a healthy structure.",
    moves: ["e2e4", "c7c6", "d2d4", "d7d5", "e4e5", "c8f5", "g1f3", "e7e6"],
    pawnStructure:
      "Closed center with White space and Black structural solidity",
    plansWhite: [
      "Use the extra space to improve pieces and support the center.",
      "Finish development before launching a wing attack.",
    ],
    plansBlack: [
      "Challenge d4 with ...c5 and avoid becoming cramped.",
      "Use forcing central breaks only when piece coordination supports them.",
    ],
    mistakes: [
      "Playing the variation by memory after the position has changed.",
      "Ignoring the opponent’s central break while chasing a side target.",
    ],
    motifs: ["...c5 break", "space advantage", "good bishop"],
  },
  {
    familySlug: "caro-kann",
    slug: "classical",
    name: "Caro-Kann Classical",
    eco: "B18",
    summary:
      "Black develops the light bishop before ...e6 after exchanging the e4 pawn.",
    moves: [
      "e2e4",
      "c7c6",
      "d2d4",
      "d7d5",
      "b1c3",
      "d5e4",
      "c3e4",
      "c8f5",
      "e4g3",
      "f5g6",
    ],
    pawnStructure: "Sound structure with early bishop development",
    plansWhite: [
      "Use development and space to keep Black tied down.",
      "Finish development before launching a wing attack.",
    ],
    plansBlack: [
      "Trade pressure sensibly and aim for a durable endgame.",
      "Use forcing central breaks only when piece coordination supports them.",
    ],
    mistakes: [
      "Playing the variation by memory after the position has changed.",
      "Ignoring the opponent’s central break while chasing a side target.",
    ],
    motifs: ["minor-piece exchanges", "endgame structure", "h-file ideas"],
  },
  {
    familySlug: "ruy-lopez",
    slug: "berlin",
    name: "Ruy Lopez Berlin",
    eco: "C67",
    summary:
      "Black develops ...Nf6 immediately and challenges White’s e4 pawn before committing the d-pawn.",
    moves: ["e2e4", "e7e5", "g1f3", "b8c6", "f1b5", "g8f6", "e1g1", "f6e4"],
    pawnStructure: "Open-game center with rapid piece pressure",
    plansWhite: [
      "Use Re1 and d4 ideas while respecting Black’s active pieces.",
      "Finish development before launching a wing attack.",
    ],
    plansBlack: [
      "Pressure e4 and seek simplification only when development supports it.",
      "Use forcing central breaks only when piece coordination supports them.",
    ],
    mistakes: [
      "Playing the variation by memory after the position has changed.",
      "Ignoring the opponent’s central break while chasing a side target.",
    ],
    motifs: ["e4 pressure", "central break", "piece activity"],
  },
  {
    familySlug: "ruy-lopez",
    slug: "exchange",
    name: "Ruy Lopez Exchange",
    eco: "C68",
    summary:
      "White exchanges bishop for knight on c6 and accepts the bishop pair trade to damage Black’s pawn structure.",
    moves: ["e2e4", "e7e5", "g1f3", "b8c6", "f1b5", "a7a6", "b5c6", "d7c6"],
    pawnStructure: "Black has doubled c-pawns but retains the bishop pair",
    plansWhite: [
      "Use the healthier kingside pawn majority and target structural weaknesses.",
      "Finish development before launching a wing attack.",
    ],
    plansBlack: [
      "Use the bishop pair and active files to compensate for the damaged queenside structure.",
      "Use forcing central breaks only when piece coordination supports them.",
    ],
    mistakes: [
      "Playing the variation by memory after the position has changed.",
      "Ignoring the opponent’s central break while chasing a side target.",
    ],
    motifs: ["bishop pair", "doubled pawns", "endgame structure"],
  },
  {
    familySlug: "italian-game",
    slug: "giuoco-piano",
    name: "Giuoco Piano",
    eco: "C53",
    summary:
      "Both sides develop bishops actively while White prepares c3 and d4.",
    moves: [
      "e2e4",
      "e7e5",
      "g1f3",
      "b8c6",
      "f1c4",
      "f8c5",
      "c2c3",
      "g8f6",
      "d2d4",
      "e5d4",
    ],
    pawnStructure: "Open center can emerge after c3-d4",
    plansWhite: [
      "Complete development before forcing the center open.",
      "Finish development before launching a wing attack.",
    ],
    plansBlack: [
      "Meet d4 actively and avoid wasting tempi chasing the bishop.",
      "Use forcing central breaks only when piece coordination supports them.",
    ],
    mistakes: [
      "Playing the variation by memory after the position has changed.",
      "Ignoring the opponent’s central break while chasing a side target.",
    ],
    motifs: ["d4 break", "f7 pressure", "central development"],
  },
  {
    familySlug: "italian-game",
    slug: "two-knights",
    name: "Two Knights Defense",
    eco: "C57",
    summary:
      "Black develops ...Nf6 and invites sharper play against f7 and the center.",
    moves: [
      "e2e4",
      "e7e5",
      "g1f3",
      "b8c6",
      "f1c4",
      "g8f6",
      "f3g5",
      "d7d5",
      "e4d5",
    ],
    pawnStructure: "Sharp open-game structure",
    plansWhite: [
      "Calculate forcing lines carefully; early knight activity must be justified tactically.",
      "Finish development before launching a wing attack.",
    ],
    plansBlack: [
      "Strike with ...d5 and use development to answer pressure on f7.",
      "Use forcing central breaks only when piece coordination supports them.",
    ],
    mistakes: [
      "Playing the variation by memory after the position has changed.",
      "Ignoring the opponent’s central break while chasing a side target.",
    ],
    motifs: ["f7 pressure", "...d5 break", "forcing calculation"],
  },
  {
    familySlug: "queens-gambit",
    slug: "declined",
    name: "Queen’s Gambit Declined",
    eco: "D35",
    summary:
      "Black supports d5 with ...e6 and develops into a resilient central structure.",
    moves: ["d2d4", "d7d5", "c2c4", "e7e6", "b1c3", "g8f6", "c1g5"],
    pawnStructure: "Tense d4-d5 center",
    plansWhite: [
      "Pressure d5 and decide whether to create an isolated queen pawn or minority attack.",
      "Finish development before launching a wing attack.",
    ],
    plansBlack: [
      "Complete development and challenge the center with ...c5.",
      "Use forcing central breaks only when piece coordination supports them.",
    ],
    mistakes: [
      "Playing the variation by memory after the position has changed.",
      "Ignoring the opponent’s central break while chasing a side target.",
    ],
    motifs: ["minority attack", "c-file", "isolated queen pawn"],
  },
  {
    familySlug: "queens-gambit",
    slug: "accepted",
    name: "Queen’s Gambit Accepted",
    eco: "D20",
    summary:
      "Black accepts the c4 pawn but usually returns it to complete development.",
    moves: [
      "d2d4",
      "d7d5",
      "c2c4",
      "d5c4",
      "g1f3",
      "g8f6",
      "e2e3",
      "e7e6",
      "f1c4",
    ],
    pawnStructure: "Open central files with temporary extra pawn on c4",
    plansWhite: [
      "Recover the pawn through development rather than queen raids.",
      "Finish development before launching a wing attack.",
    ],
    plansBlack: [
      "Use the time White spends recovering c4 to develop rapidly.",
      "Use forcing central breaks only when piece coordination supports them.",
    ],
    mistakes: [
      "Playing the variation by memory after the position has changed.",
      "Ignoring the opponent’s central break while chasing a side target.",
    ],
    motifs: ["development tempo", "central break", "isolated pawn"],
  },
  {
    familySlug: "london-system",
    slug: "classical-setup",
    name: "London Classical Setup",
    eco: "D02",
    summary: "White establishes Bf4, Nf3 and e3 before deciding on c4 or e4.",
    moves: ["d2d4", "d7d5", "c1f4", "g8f6", "g1f3", "e7e6", "e2e3", "f8d6"],
    pawnStructure: "Solid d4-e3 center with bishop outside the chain",
    plansWhite: [
      "Finish development and choose a central break based on Black’s setup.",
      "Finish development before launching a wing attack.",
    ],
    plansBlack: [
      "Challenge d4 with ...c5 and question the f4 bishop.",
      "Use forcing central breaks only when piece coordination supports them.",
    ],
    mistakes: [
      "Playing the variation by memory after the position has changed.",
      "Ignoring the opponent’s central break while chasing a side target.",
    ],
    motifs: ["Ne5 outpost", "e4 break", "...c5 break"],
  },
  {
    familySlug: "london-system",
    slug: "early-c5",
    name: "London versus early ...c5",
    eco: "D02",
    summary:
      "Black challenges the London center with ...c5 before White completes the usual setup.",
    moves: ["d2d4", "g8f6", "c1f4", "c7c5", "e2e3", "d7d5", "g1f3", "b8c6"],
    pawnStructure: "Early central tension rather than a fixed setup",
    plansWhite: [
      "Treat the position concretely instead of playing London moves by habit.",
      "Finish development before launching a wing attack.",
    ],
    plansBlack: [
      "Use ...c5 and ...Nc6 to attack d4 before White settles.",
      "Use forcing central breaks only when piece coordination supports them.",
    ],
    mistakes: [
      "Playing the variation by memory after the position has changed.",
      "Ignoring the opponent’s central break while chasing a side target.",
    ],
    motifs: ["central tension", "...c5 break", "development"],
  },
  {
    familySlug: "kings-indian-defense",
    slug: "classical",
    name: "King’s Indian Classical",
    eco: "E90",
    summary:
      "Both sides complete development before Black challenges White’s broad center with ...e5.",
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
      "f1e2",
      "e7e5",
    ],
    pawnStructure: "White space versus Black kingside counterplay",
    plansWhite: [
      "Use queenside space and decide carefully when to close or open the center.",
      "Finish development before launching a wing attack.",
    ],
    plansBlack: [
      "Build kingside activity after fixing the center with ...e5.",
      "Use forcing central breaks only when piece coordination supports them.",
    ],
    mistakes: [
      "Playing the variation by memory after the position has changed.",
      "Ignoring the opponent’s central break while chasing a side target.",
    ],
    motifs: ["...e5 break", "kingside pawn storm", "queenside space"],
  },
  {
    familySlug: "kings-indian-defense",
    slug: "samisch",
    name: "Sämisch Variation",
    eco: "E80",
    summary:
      "White supports e4 with f3, building a large center and flexible kingside structure.",
    moves: [
      "d2d4",
      "g8f6",
      "c2c4",
      "g7g6",
      "b1c3",
      "f8g7",
      "e2e4",
      "d7d6",
      "f2f3",
    ],
    pawnStructure: "Broad center supported by f3",
    plansWhite: [
      "Use the space to prepare Be3, Qd2 and expansion without delaying king safety too long.",
      "Finish development before launching a wing attack.",
    ],
    plansBlack: [
      "Strike at the center with ...e5 or ...c5 before White consolidates.",
      "Use forcing central breaks only when piece coordination supports them.",
    ],
    mistakes: [
      "Playing the variation by memory after the position has changed.",
      "Ignoring the opponent’s central break while chasing a side target.",
    ],
    motifs: ["center undermining", "queenside expansion", "king safety"],
  },
  {
    familySlug: "nimzo-indian",
    slug: "classical",
    name: "Nimzo-Indian Classical",
    eco: "E32",
    summary:
      "White uses Qc2 to support e4 and avoid immediate structural damage on c3.",
    moves: ["d2d4", "g8f6", "c2c4", "e7e6", "b1c3", "f8b4", "d1c2", "e8g8"],
    pawnStructure: "Pin on c3 with flexible central structure",
    plansWhite: [
      "Prepare e4 while keeping the bishop pair and c-pawns intact when possible.",
      "Finish development before launching a wing attack.",
    ],
    plansBlack: [
      "Pressure c3/e4 and challenge with ...c5 or ...d5.",
      "Use forcing central breaks only when piece coordination supports them.",
    ],
    mistakes: [
      "Playing the variation by memory after the position has changed.",
      "Ignoring the opponent’s central break while chasing a side target.",
    ],
    motifs: ["pin on c3", "bishop pair", "central pressure"],
  },
  {
    familySlug: "nimzo-indian",
    slug: "rubinstein",
    name: "Nimzo-Indian Rubinstein",
    eco: "E41",
    summary:
      "White builds with e3 and Bd3, accepting that Black may exchange on c3.",
    moves: [
      "d2d4",
      "g8f6",
      "c2c4",
      "e7e6",
      "b1c3",
      "f8b4",
      "e2e3",
      "e8g8",
      "f1d3",
      "d7d5",
    ],
    pawnStructure: "Classical center with possible doubled c-pawns",
    plansWhite: [
      "Use development and the bishop pair to compensate if the structure changes.",
      "Finish development before launching a wing attack.",
    ],
    plansBlack: [
      "Pressure the center and decide when exchanging on c3 is useful.",
      "Use forcing central breaks only when piece coordination supports them.",
    ],
    mistakes: [
      "Playing the variation by memory after the position has changed.",
      "Ignoring the opponent’s central break while chasing a side target.",
    ],
    motifs: ["bishop pair", "doubled pawns", "d5 tension"],
  },
  {
    familySlug: "english-opening",
    slug: "four-knights",
    name: "English Four Knights",
    eco: "A28",
    summary:
      "Both sides develop knights naturally while keeping several pawn structures available.",
    moves: ["c2c4", "e7e5", "b1c3", "g8f6", "g1f3", "b8c6"],
    pawnStructure: "Flexible flank opening with central transpositions",
    plansWhite: [
      "Control d5 and choose between g3, d3 or an eventual d4 break.",
      "Finish development before launching a wing attack.",
    ],
    plansBlack: [
      "Use central space and active development without drifting into passivity.",
      "Use forcing central breaks only when piece coordination supports them.",
    ],
    mistakes: [
      "Playing the variation by memory after the position has changed.",
      "Ignoring the opponent’s central break while chasing a side target.",
    ],
    motifs: ["d5 control", "reversed Sicilian", "transpositions"],
  },
  {
    familySlug: "english-opening",
    slug: "symmetrical",
    name: "Symmetrical English",
    eco: "A34",
    summary:
      "Black mirrors c4 with ...c5, producing a flexible battle over d4 and d5.",
    moves: ["c2c4", "c7c5", "g1f3", "g8f6", "b1c3", "b8c6", "g2g3", "g7g6"],
    pawnStructure: "Symmetrical flank structure",
    plansWhite: [
      "Create an asymmetry through d4, b4 or piece placement rather than copying moves.",
      "Finish development before launching a wing attack.",
    ],
    plansBlack: [
      "Stay flexible and challenge whichever central break White chooses.",
      "Use forcing central breaks only when piece coordination supports them.",
    ],
    mistakes: [
      "Playing the variation by memory after the position has changed.",
      "Ignoring the opponent’s central break while chasing a side target.",
    ],
    motifs: ["d5 control", "open files", "queenside space"],
  },
  {
    familySlug: "scandinavian-defense",
    slug: "qa5",
    name: "Scandinavian ...Qa5",
    eco: "B01",
    summary:
      "Black recaptures on d5 with the queen and retreats to a5 after Nc3 gains tempo.",
    moves: ["e2e4", "d7d5", "e4d5", "d8d5", "b1c3", "d5a5", "d2d4"],
    pawnStructure: "White development lead versus exposed queen",
    plansWhite: [
      "Use natural development with tempo; do not overextend just to chase the queen.",
      "Finish development before launching a wing attack.",
    ],
    plansBlack: [
      "Limit queen moves and complete development quickly.",
      "Use forcing central breaks only when piece coordination supports them.",
    ],
    mistakes: [
      "Playing the variation by memory after the position has changed.",
      "Ignoring the opponent’s central break while chasing a side target.",
    ],
    motifs: ["development with tempo", "queen exposure", "central lead"],
  },
  {
    familySlug: "scandinavian-defense",
    slug: "modern-nf6",
    name: "Modern Scandinavian",
    eco: "B01",
    summary:
      "Black delays queen recapture and develops ...Nf6 against the d5 pawn.",
    moves: ["e2e4", "d7d5", "e4d5", "g8f6", "d2d4", "f6d5", "g1f3"],
    pawnStructure: "Open center with rapid piece development",
    plansWhite: [
      "Use the extra central space to develop smoothly.",
      "Finish development before launching a wing attack.",
    ],
    plansBlack: [
      "Recover the pawn with pieces and avoid falling behind in development.",
      "Use forcing central breaks only when piece coordination supports them.",
    ],
    mistakes: [
      "Playing the variation by memory after the position has changed.",
      "Ignoring the opponent’s central break while chasing a side target.",
    ],
    motifs: ["central development", "tempo", "open files"],
  },
  {
    familySlug: "pirc-defense",
    slug: "classical",
    name: "Pirc Classical",
    eco: "B08",
    summary:
      "White develops Nf3 while Black fianchettos and waits to challenge the center.",
    moves: ["e2e4", "d7d6", "d2d4", "g8f6", "b1c3", "g7g6", "g1f3", "f8g7"],
    pawnStructure: "White broad center versus fianchetto pressure",
    plansWhite: [
      "Develop naturally and keep the center flexible enough to answer ...e5 or ...c5.",
      "Finish development before launching a wing attack.",
    ],
    plansBlack: [
      "Use the g7 bishop and timely pawn breaks to undermine the center.",
      "Use forcing central breaks only when piece coordination supports them.",
    ],
    mistakes: [
      "Playing the variation by memory after the position has changed.",
      "Ignoring the opponent’s central break while chasing a side target.",
    ],
    motifs: ["fianchetto pressure", "center undermining", "...e5 break"],
  },
  {
    familySlug: "pirc-defense",
    slug: "austrian-attack",
    name: "Pirc Austrian Attack",
    eco: "B09",
    summary:
      "White supports e5 with f4 and claims more central and kingside space.",
    moves: [
      "e2e4",
      "d7d6",
      "d2d4",
      "g8f6",
      "b1c3",
      "g7g6",
      "f2f4",
      "f8g7",
      "g1f3",
    ],
    pawnStructure: "Large White center with kingside ambitions",
    plansWhite: [
      "Develop before pushing further and keep control of e5.",
      "Finish development before launching a wing attack.",
    ],
    plansBlack: [
      "Counterstrike in the center before the pawn mass becomes stable.",
      "Use forcing central breaks only when piece coordination supports them.",
    ],
    mistakes: [
      "Playing the variation by memory after the position has changed.",
      "Ignoring the opponent’s central break while chasing a side target.",
    ],
    motifs: ["e5 push", "center undermining", "king safety"],
  },
  {
    familySlug: "dutch-defense",
    slug: "leningrad",
    name: "Dutch Leningrad",
    eco: "A87",
    summary:
      "Black combines ...f5 with a kingside fianchetto for dynamic control of e4.",
    moves: [
      "d2d4",
      "f7f5",
      "g2g3",
      "g8f6",
      "f1g2",
      "g7g6",
      "g1f3",
      "f8g7",
      "e1g1",
    ],
    pawnStructure: "Kingside space with dark-square commitments",
    plansWhite: [
      "Pressure e4 and use central breaks before Black builds an attack.",
      "Finish development before launching a wing attack.",
    ],
    plansBlack: [
      "Complete development and prepare ...e5 while keeping the king secure.",
      "Use forcing central breaks only when piece coordination supports them.",
    ],
    mistakes: [
      "Playing the variation by memory after the position has changed.",
      "Ignoring the opponent’s central break while chasing a side target.",
    ],
    motifs: ["e4 control", "fianchetto pressure", "...e5 break"],
  },
  {
    familySlug: "dutch-defense",
    slug: "stonewall",
    name: "Dutch Stonewall",
    eco: "A90",
    summary:
      "Black builds pawns on f5, e6 and d5, accepting dark-square weaknesses for a strong e4 outpost.",
    moves: [
      "d2d4",
      "f7f5",
      "g1f3",
      "g8f6",
      "e2e3",
      "e7e6",
      "f1d3",
      "d7d5",
      "e1g1",
      "f8d6",
    ],
    pawnStructure: "Fixed dark-square structure with e4 ambitions",
    plansWhite: [
      "Attack the dark squares and avoid giving Black an easy kingside buildup.",
      "Finish development before launching a wing attack.",
    ],
    plansBlack: [
      "Use the e4 outpost and piece activity to justify the rigid pawn chain.",
      "Use forcing central breaks only when piece coordination supports them.",
    ],
    mistakes: [
      "Playing the variation by memory after the position has changed.",
      "Ignoring the opponent’s central break while chasing a side target.",
    ],
    motifs: ["e4 outpost", "dark-square weaknesses", "kingside attack"],
  },
];

export function getOpeningVariation(familySlug: string, slug: string) {
  return OPENING_VARIATIONS.find(
    (item) => item.familySlug === familySlug && item.slug === slug,
  );
}
export function variationsForOpening(familySlug: string) {
  return OPENING_VARIATIONS.filter((item) => item.familySlug === familySlug);
}
