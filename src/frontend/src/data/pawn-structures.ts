export interface PawnStructureDefinition {
  slug: string;
  name: string;
  summary: string;
  recognition: string[];
  plansWhite: string[];
  plansBlack: string[];
  pawnBreaks: string[];
  piecePlacement: string[];
  commonMistakes: string[];
  relatedOpenings: string[];
  trainingQuestion: string;
}

export const PAWN_STRUCTURES: PawnStructureDefinition[] = [
  {
    slug: "isolated-queen-pawn",
    name: "Isolated queen pawn",
    summary:
      "A central d-pawn without friendly c- or e-pawns. It can provide space and activity, but it also becomes a fixed target when pieces are exchanged.",
    recognition: [
      "A lone d-pawn with no friendly pawn on the c- or e-file",
      "Open or semi-open c- and e-files around the pawn",
      "The square directly in front of the pawn often becomes a blockade square",
    ],
    plansWhite: [
      "Use activity before heavy simplification",
      "Support the d4-d5 break when it is tactically justified",
      "Place pieces on active central and kingside squares",
    ],
    plansBlack: [
      "Blockade the pawn before attacking it",
      "Trade active attacking pieces when exchanges favor the defender",
      "Use pressure on the d-file and the square in front of the pawn",
    ],
    pawnBreaks: [
      "d4-d5 is the thematic freeing break",
      "Occasional f-pawn expansion can support kingside activity",
    ],
    piecePlacement: [
      "Knight on e5 can be a strong attacking piece",
      "Defending side often wants a knight on d5",
      "Rooks frequently belong on c- and e-files",
    ],
    commonMistakes: [
      "Treating the isolated pawn as only a weakness and missing its dynamic value",
      "Trading too many active pieces without compensation",
      "Pushing d5 before development and tactical support are ready",
    ],
    relatedOpenings: [
      "Queen's Gambit Accepted",
      "Tarrasch Defense",
      "Panov-Botvinnik Attack",
    ],
    trainingQuestion:
      "Is this position asking for activity now, or can the isolated pawn safely be defended into an endgame?",
  },
  {
    slug: "carlsbad-structure",
    name: "Carlsbad pawn structure",
    summary:
      "A classic queenside structure in which one side often uses a minority attack while the other seeks central or kingside play.",
    recognition: [
      "White commonly has pawns on c4 and d4 against Black pawns on c6 and d5",
      "The queenside pawn majority belongs to the side defending the minority attack",
      "The e-file is often open or semi-open",
    ],
    plansWhite: [
      "Use b4-b5 to create a c6 target",
      "Prepare central expansion with f3 and e4 when conditions allow",
      "Occupy useful queenside files after pawn exchanges",
    ],
    plansBlack: [
      "Create kingside activity before the queenside weakness becomes permanent",
      "Use ...Ne4 and piece activity in the center",
      "Meet the minority attack with timely ...b5 or piece pressure when sound",
    ],
    pawnBreaks: [
      "b4-b5 minority attack",
      "f3-e4 central expansion",
      "...c5 can transform the structure when achievable",
    ],
    piecePlacement: [
      "White rooks often use b- and c-files",
      "Black pieces frequently centralize toward e4",
      "The light-squared bishops influence the queenside plan",
    ],
    commonMistakes: [
      "Playing b5 without enough support",
      "Assuming the minority attack is automatic regardless of king safety",
      "Ignoring central counterplay while attacking c6",
    ],
    relatedOpenings: [
      "Queen's Gambit Declined",
      "Exchange Queen's Gambit",
      "Carlsbad structures from Slav move orders",
    ],
    trainingQuestion:
      "Which side benefits more from changing the pawn structure right now: the minority attacker or the side seeking central play?",
  },
  {
    slug: "hanging-pawns",
    name: "Hanging pawns",
    summary:
      "Adjacent pawns, usually on c4 and d4, with no neighboring b- or e-pawns. They control space and can advance, but may become targets if immobilized.",
    recognition: [
      "Friendly c- and d-pawns stand side by side",
      "No friendly pawn protects them from the b- or e-file",
      "Open files usually sit beside the pawn pair",
    ],
    plansWhite: [
      "Use the space advantage to keep pieces active",
      "Prepare d4-d5 or c4-c5 when the advance creates tactical or positional gains",
      "Avoid passive defense of both pawns",
    ],
    plansBlack: [
      "Blockade the pawns before attacking them",
      "Force one pawn to advance and create a fixed target",
      "Exchange active pieces to reduce dynamic compensation",
    ],
    pawnBreaks: [
      "d4-d5 is often the main central break",
      "c4-c5 can gain space or fix queenside targets",
    ],
    piecePlacement: [
      "Rooks belong on adjacent open files",
      "Knights seek central blockade squares",
      "Bishops gain scope when one hanging pawn advances",
    ],
    commonMistakes: [
      "Advancing one pawn without calculating the squares left behind",
      "Allowing both pawns to be blockaded",
      "Trading into a passive ending where both become weaknesses",
    ],
    relatedOpenings: ["Queen's Gambit", "Nimzo-Indian", "Queen's Indian"],
    trainingQuestion:
      "Can the hanging pawns advance with tempo, or has the position reached the point where they need active piece support instead?",
  },
  {
    slug: "maroczy-bind",
    name: "Maroczy Bind",
    summary:
      "A space-gaining structure with pawns commonly on c4 and e4 that restrains ...d5 and limits central counterplay.",
    recognition: [
      "White pawns commonly occupy c4 and e4",
      "Black's ...d5 break is restricted",
      "The d4 square can become an important outpost",
    ],
    plansWhite: [
      "Maintain the bind without overextending",
      "Improve pieces before deciding on a pawn break",
      "Restrict freeing breaks such as ...b5 and ...d5",
    ],
    plansBlack: [
      "Prepare ...b5 or ...d5 under favorable circumstances",
      "Trade pieces that enforce the bind",
      "Use queenside pressure and dark-square activity",
    ],
    pawnBreaks: [
      "...b5 is a principal freeing idea",
      "...d5 is the ideal central break when tactically possible",
      "White may use f4-f5 in attacking versions",
    ],
    piecePlacement: [
      "White knights often use d5",
      "Black rooks support queenside pawn breaks",
      "Dark-squared bishops can be central to counterplay",
    ],
    commonMistakes: [
      "Maintaining space but failing to improve pieces",
      "Allowing ...d5 without noticing the structure has changed",
      "Pushing c5 or e5 without accounting for newly weakened squares",
    ],
    relatedOpenings: ["Accelerated Dragon", "Sicilian Kan", "English Opening"],
    trainingQuestion:
      "Which freeing break is Black preparing, and what piece move best keeps the bind useful rather than merely static?",
  },
  {
    slug: "stonewall-structure",
    name: "Stonewall structure",
    summary:
      "A locked dark-square chain that grants space and attacking chances while leaving predictable light-square weaknesses.",
    recognition: [
      "A typical chain includes pawns on f4, e3 and d4",
      "The e5 square is strongly controlled",
      "Light squares such as e4 can become sensitive",
    ],
    plansWhite: [
      "Use the e5 outpost and kingside space",
      "Coordinate pieces before launching a direct attack",
      "Improve the traditionally bad light-squared bishop",
    ],
    plansBlack: [
      "Challenge e5 and the dark-square chain",
      "Exploit light-square holes",
      "Trade the attacking knight when possible",
    ],
    pawnBreaks: [
      "g-pawn expansion can support an attack",
      "c-pawn breaks can challenge the base of the chain",
      "...c5 is a common counterstrike",
    ],
    piecePlacement: [
      "Knight on e5 is thematic",
      "White's light bishop needs an active route",
      "Black pieces often pressure e4 and c4",
    ],
    commonMistakes: [
      "Launching a kingside attack while the queenside and center are undeveloped",
      "Ignoring the bad bishop problem",
      "Allowing a favorable central break that dissolves the chain",
    ],
    relatedOpenings: [
      "Stonewall Attack",
      "Dutch Stonewall",
      "Colle structures",
    ],
    trainingQuestion:
      "Which piece is currently worst placed, and can improving it strengthen the attack without weakening the pawn chain?",
  },
  {
    slug: "french-chain",
    name: "French pawn chain",
    summary:
      "A closed central chain in which each side usually attacks the base of the opponent's pawn chain rather than its strongest point.",
    recognition: [
      "White often has pawns on e5 and d4 against Black pawns on e6 and d5",
      "The center is closed",
      "Play naturally shifts toward opposite wings",
    ],
    plansWhite: [
      "Gain kingside space",
      "Support f4-f5 when development permits",
      "Protect the d4 base while using e5 space",
    ],
    plansBlack: [
      "Attack d4 with ...c5",
      "Use ...f6 to challenge the e5 spearhead",
      "Create queenside pressure through the c-file",
    ],
    pawnBreaks: [
      "...c5 attacks the chain base",
      "...f6 challenges the front",
      "f4-f5 can expand White's kingside",
    ],
    piecePlacement: [
      "Black's light bishop often needs a route outside the chain",
      "White knights frequently use f3 and e2/g3",
      "Rooks align with the wing where files are likely to open",
    ],
    commonMistakes: [
      "Attacking the strongest point of the chain without preparation",
      "Opening the center while the king is unsafe",
      "Ignoring the opponent's counterplay on the opposite wing",
    ],
    relatedOpenings: [
      "French Defense",
      "Advance Variation",
      "Closed center structures",
    ],
    trainingQuestion:
      "Which pawn is the true base of the chain, and which break attacks it most efficiently?",
  },
  {
    slug: "kings-indian-locked-center",
    name: "King's Indian locked center",
    summary:
      "A closed center where White usually gains queenside space while Black seeks kingside counterplay and a timed pawn storm.",
    recognition: [
      "White often has pawns on d5 and e4 against Black pawns on d6 and e5",
      "The center is locked",
      "The sides naturally gain space on different wings",
    ],
    plansWhite: [
      "Expand with c5 and queenside files",
      "Use the d5 space to restrict Black",
      "Avoid unnecessary king-side weakening",
    ],
    plansBlack: [
      "Prepare ...f5-f4",
      "Coordinate pieces for kingside attack",
      "Use ...g5-g4 only when the center remains closed enough",
    ],
    pawnBreaks: [
      "c4-c5 on the queenside",
      "...f7-f5 on the kingside",
      "Occasional ...c6 can challenge the d5 chain",
    ],
    piecePlacement: [
      "Black knight routes often support f4 and kingside squares",
      "White rooks use c- and b-files",
      "The dark-squared bishops can become major attacking pieces",
    ],
    commonMistakes: [
      "Opening the center for the opponent while attacking on the wing",
      "Playing pawn storms before pieces are ready",
      "Failing to estimate which wing race is faster",
    ],
    relatedOpenings: [
      "King's Indian Defense",
      "Benoni transpositions",
      "Closed center middlegames",
    ],
    trainingQuestion:
      "Which wing race is faster after the next pawn break, and does opening the center favor the attacking side or the defender?",
  },
  {
    slug: "hedgehog-structure",
    name: "Hedgehog structure",
    summary:
      "A compact setup with pawns commonly on a6, b6, d6 and e6 that concedes space but preserves flexible breaks and counterplay.",
    recognition: [
      "Black's pawns frequently sit on the sixth rank",
      "White has more space but few immediate pawn targets",
      "...b5 and ...d5 are the central freeing ideas",
    ],
    plansWhite: [
      "Improve pieces without giving Black a tactical break",
      "Control ...b5 and ...d5",
      "Use space to create multiple points of pressure",
    ],
    plansBlack: [
      "Stay flexible until a freeing break is tactically sound",
      "Coordinate pieces behind the compact pawn shell",
      "Exploit overextension if White presses too quickly",
    ],
    pawnBreaks: ["...b5 queenside break", "...d5 central break"],
    piecePlacement: [
      "Black rooks often support b- and d-file breaks",
      "White pieces occupy active central squares",
      "Queen and bishops can support sudden tactical expansion",
    ],
    commonMistakes: [
      "Equating lack of space with a lost position",
      "Forcing ...b5 or ...d5 before tactical preparation",
      "White overextending because the position looks passive",
    ],
    relatedOpenings: [
      "English Opening",
      "Sicilian Kan",
      "Queen's Indian structures",
    ],
    trainingQuestion:
      "Is the compact side ready for ...b5 or ...d5, and what tactical detail decides whether the break works now?",
  },
  {
    slug: "benoni-structure",
    name: "Benoni structure",
    summary:
      "An asymmetric center where White owns central space and Black seeks queenside activity and dynamic counterplay.",
    recognition: [
      "White often has a pawn on d5 against Black pawns on d6 and e6",
      "Black commonly has a queenside pawn majority",
      "The e-file and queenside diagonals are important",
    ],
    plansWhite: [
      "Use central space and the e4 pawn",
      "Prepare e4-e5 when tactically sound",
      "Control queenside counterplay before starting direct action",
    ],
    plansBlack: [
      "Use ...b5 for queenside activity",
      "Pressure e4 and central dark squares",
      "Create piece activity rather than passively defending",
    ],
    pawnBreaks: [
      "e4-e5 central break",
      "...b7-b5 queenside break",
      "f4-f5 can support kingside expansion",
    ],
    piecePlacement: [
      "White knights often route toward c4/e4",
      "Black's dark bishop is active on the long diagonal",
      "Rooks support e- and b-file pressure",
    ],
    commonMistakes: [
      "White expanding without controlling ...b5",
      "Black playing passively and allowing a free e5 break",
      "Trading dynamic pieces without considering the static structure",
    ],
    relatedOpenings: [
      "Modern Benoni",
      "Benoni structures",
      "King's Indian transpositions",
    ],
    trainingQuestion:
      "Which side's thematic break is closer to being tactically ready: e5 or ...b5?",
  },
  {
    slug: "scheveningen-structure",
    name: "Scheveningen structure",
    summary:
      "A flexible Sicilian center with Black pawns on d6 and e6, balancing central control against White's space and attacking chances.",
    recognition: [
      "Black pawns commonly occupy d6 and e6",
      "The d5 square is strategically important",
      "White often owns more space and attacking prospects",
    ],
    plansWhite: [
      "Use f4-f5 when the king and center permit",
      "Control d5",
      "Coordinate pieces before sacrificing against e6 or f7",
    ],
    plansBlack: [
      "Challenge the center with ...d5 when possible",
      "Use queenside activity with ...b5",
      "Counterattack before White's kingside build-up becomes overwhelming",
    ],
    pawnBreaks: [
      "f4-f5 for White",
      "...d5 central liberation",
      "...b5 queenside expansion",
    ],
    piecePlacement: [
      "White knights and bishops point toward kingside targets",
      "Black rooks and queen support ...d5",
      "The c-file often becomes useful after exchanges",
    ],
    commonMistakes: [
      "Launching f5 without checking central counterplay",
      "Allowing d5 without compensation",
      "Black waiting too long to create counterplay",
    ],
    relatedOpenings: [
      "Sicilian Scheveningen",
      "Najdorf transpositions",
      "Classical Sicilian",
    ],
    trainingQuestion:
      "Is the center stable enough for a kingside attack, or does the opponent have a central break that changes the calculation?",
  },
  {
    slug: "symmetrical-isolated-pawns",
    name: "Symmetrical isolated pawns",
    summary:
      "A balanced-looking structure in which matching isolated pawns can still create different piece activity and favorable transformation opportunities.",
    recognition: [
      "Both sides have similarly isolated central pawns",
      "The pawn weaknesses may cancel statically but not dynamically",
      "Open files make piece activity unusually important",
    ],
    plansWhite: [
      "Use superior activity rather than assuming the structure is equal",
      "Look for favorable exchanges that leave the opponent's pawn weaker",
      "Create entry squares on open files",
    ],
    plansBlack: [
      "Match activity and avoid passive symmetry",
      "Use tactical pressure on the opposing isolated pawn",
      "Seek transformations that improve the minor-piece balance",
    ],
    pawnBreaks: [
      "Central pawn advances can change which isolated pawn is weak",
      "Wing pawn breaks may create a second weakness",
    ],
    piecePlacement: [
      "Rooks belong on central open files",
      "Knights value blockade squares",
      "Active kings matter quickly after queen exchanges",
    ],
    commonMistakes: [
      "Assuming symmetry means there is no plan",
      "Trading into a worse minor-piece ending",
      "Ignoring the timing of a central pawn advance",
    ],
    relatedOpenings: [
      "Exchange structures",
      "Symmetrical Queen's Gambit positions",
      "Open-file middlegames",
    ],
    trainingQuestion:
      "Which side can transform the symmetrical structure into a favorable asymmetry first?",
  },
  {
    slug: "pawn-majority-endgame",
    name: "Queenside and kingside pawn majorities",
    summary:
      "Endgame structures in which each side owns a pawn majority on one wing and the race between creating passed pawns drives the plan.",
    recognition: [
      "One side has an extra pawn count on one wing while the opponent has a majority on the other",
      "Kings and passed-pawn races become central",
      "Remote majorities can distract the enemy king",
    ],
    plansWhite: [
      "Create a passed pawn without fixing all pawns on vulnerable squares",
      "Use the king before rushing the pawn majority",
      "Calculate whether exchanges improve the race",
    ],
    plansBlack: [
      "Activate the king toward the more dangerous majority",
      "Fix enemy pawns before creating a passer",
      "Use tempo moves to gain opposition or reserve tempi",
    ],
    pawnBreaks: [
      "Use exchanges to create the outside passer",
      "Avoid automatic pawn trades that remove useful reserve tempi",
    ],
    piecePlacement: [
      "Kings belong in the center",
      "Rooks should normally stay active behind or beside passed pawns",
      "Minor pieces should blockade before attacking",
    ],
    commonMistakes: [
      "Creating a passed pawn too early and losing it",
      "Ignoring king distance",
      "Trading pawns without counting tempi",
    ],
    relatedOpenings: [
      "Many queenless middlegames",
      "Rook endgames",
      "Minor-piece endings",
    ],
    trainingQuestion:
      "Which majority can create a passed pawn with the fewest tempi, and where must the king be before the race begins?",
  },
];

export function getPawnStructure(
  slug: string,
): PawnStructureDefinition | undefined {
  return PAWN_STRUCTURES.find((item) => item.slug === slug);
}
