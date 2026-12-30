export interface ChessTerm {
  slug: string;
  title: string;
  description: string;
  sections: { heading: string; body: string }[];
  related: { label: string; href: string }[];
}

export const CHESS_TERMS: ChessTerm[] = [
  {
    slug: "fianchetto",
    title: "Fianchetto",
    description:
      "A fianchetto develops a bishop to g2 or b2 for White, or g7 or b7 for Black, usually after moving the adjacent knight pawn one square.",
    sections: [
      {
        heading: "Core idea",
        body: "The bishop gains a long diagonal and can influence the center from the flank.",
      },
      {
        heading: "Practical use",
        body: "The pawn move slightly changes king-side or queen-side dark-square control, so the bishop often becomes an important defender too.",
      },
      {
        heading: "Common mistake",
        body: "Do not call every bishop on g2 or g7 strong; blocked diagonals still need pawn breaks or exchanges.",
      },
    ],
    related: [
      {
        label: "Chess terms",
        href: "/chess-terms",
      },
      {
        label: "Learn chess",
        href: "/learn",
      },
    ],
  },
  {
    slug: "gambit",
    title: "Gambit",
    description:
      "A gambit deliberately offers material, usually a pawn, in exchange for development, central control, open lines or initiative.",
    sections: [
      {
        heading: "Core idea",
        body: "A gambit is an investment rather than a free pawn giveaway. The compensation must appear in time, space or activity.",
      },
      {
        heading: "Practical use",
        body: "The accepting side should ask whether keeping the extra material costs too many tempi.",
      },
      {
        heading: "Common mistake",
        body: "Declining a gambit is often possible, but the resulting structure may give the gambiteer the center without material compensation.",
      },
    ],
    related: [
      {
        label: "Chess terms",
        href: "/chess-terms",
      },
      {
        label: "Learn chess",
        href: "/learn",
      },
    ],
  },
  {
    slug: "battery",
    title: "Battery",
    description:
      "A battery places two long-range pieces on the same line so one supports or amplifies the pressure of the other.",
    sections: [
      {
        heading: "Core idea",
        body: "Queen and bishop batteries often target h7 or h2; doubled rooks form a file battery.",
      },
      {
        heading: "Practical use",
        body: "The front piece may move with tempo and reveal the rear piece, creating discovered attacks.",
      },
      {
        heading: "Common mistake",
        body: "Before building a battery, make sure the target matters and the pieces are not vulnerable to a tempo attack.",
      },
    ],
    related: [
      {
        label: "Chess terms",
        href: "/chess-terms",
      },
      {
        label: "Learn chess",
        href: "/learn",
      },
    ],
  },
  {
    slug: "exchange-sacrifice",
    title: "Exchange sacrifice",
    description:
      "An exchange sacrifice gives up a rook for a bishop or knight to obtain positional or tactical compensation.",
    sections: [
      {
        heading: "Core idea",
        body: "The material cost is roughly the difference between rook and minor piece, but concrete position matters more than arithmetic.",
      },
      {
        heading: "Practical use",
        body: "Typical compensation includes a trapped king, dominant minor piece, destroyed pawn structure or control of key squares.",
      },
      {
        heading: "Common mistake",
        body: "Do not label every rook-for-minor trade a sacrifice; sometimes the rook would be lost anyway or the sequence wins material back immediately.",
      },
    ],
    related: [
      {
        label: "Chess terms",
        href: "/chess-terms",
      },
      {
        label: "Learn chess",
        href: "/learn",
      },
    ],
  },
  {
    slug: "pawn-chain",
    title: "Pawn chain",
    description:
      "A pawn chain is a connected diagonal line of pawns in which each pawn supports the one in front of it.",
    sections: [
      {
        heading: "Core idea",
        body: "The base of the chain is often the most practical target because attacking the head can simply push it forward.",
      },
      {
        heading: "Practical use",
        body: "Closed centers make chain direction important: players commonly attack on the side toward which their pawns point.",
      },
      {
        heading: "Common mistake",
        body: "Pawn breaks can undermine the chain even when direct captures are impossible.",
      },
    ],
    related: [
      {
        label: "Chess terms",
        href: "/chess-terms",
      },
      {
        label: "Learn chess",
        href: "/learn",
      },
    ],
  },
  {
    slug: "clearance-sacrifice",
    title: "Clearance sacrifice",
    description:
      "A clearance sacrifice gives material to vacate a square, file, rank or diagonal for another piece.",
    sections: [
      {
        heading: "Core idea",
        body: "The value lies in the line or square that becomes available after the sacrifice.",
      },
      {
        heading: "Practical use",
        body: "Checks and mating attacks are common reasons to clear a rook file or bishop diagonal.",
      },
      {
        heading: "Common mistake",
        body: "Calculate whether the opponent must accept the sacrifice; if they can decline it, the cleared line may never appear.",
      },
    ],
    related: [
      {
        label: "Chess terms",
        href: "/chess-terms",
      },
      {
        label: "Learn chess",
        href: "/learn",
      },
    ],
  },
  {
    slug: "underpromotion",
    title: "Underpromotion",
    description:
      "Underpromotion means promoting a pawn to a rook, bishop or knight instead of a queen.",
    sections: [
      {
        heading: "Core idea",
        body: "A knight promotion can give a unique check or fork that a queen cannot reproduce.",
      },
      {
        heading: "Practical use",
        body: "A rook or bishop promotion can avoid stalemate in rare endgames.",
      },
      {
        heading: "Common mistake",
        body: "Always compare the legal promotion choices rather than assuming the queen is automatic.",
      },
    ],
    related: [
      {
        label: "Chess terms",
        href: "/chess-terms",
      },
      {
        label: "Learn chess",
        href: "/learn",
      },
    ],
  },
  {
    slug: "perpetual-check",
    title: "Perpetual check",
    description:
      "Perpetual check is a practical description for a sequence of repeated checks from which the king cannot escape without allowing repetition.",
    sections: [
      {
        heading: "Core idea",
        body: "The game is drawn through the applicable repetition rule, not because “perpetual check” is a separate result in the laws.",
      },
      {
        heading: "Practical use",
        body: "Attackers use perpetual check as a saving resource when material is worse but king exposure is permanent.",
      },
      {
        heading: "Common mistake",
        body: "Defenders should test whether one king move, block or queen trade breaks the cycle safely.",
      },
    ],
    related: [
      {
        label: "Chess terms",
        href: "/chess-terms",
      },
      {
        label: "Learn chess",
        href: "/learn",
      },
    ],
  },
  {
    slug: "fortress",
    title: "Fortress",
    description:
      "A fortress is a defensive setup that cannot be broken by normal progress despite a material disadvantage.",
    sections: [
      {
        heading: "Core idea",
        body: "Fortresses often rely on fixed pawn structures, inaccessible entry squares and a king that cannot be displaced.",
      },
      {
        heading: "Practical use",
        body: "Engine evaluations can be misleading at shallow depth when the stronger side has material but no practical breakthrough.",
      },
      {
        heading: "Common mistake",
        body: "Before claiming a fortress, verify that the attacker has no zugzwang, pawn sacrifice or route around the blockade.",
      },
    ],
    related: [
      {
        label: "Chess terms",
        href: "/chess-terms",
      },
      {
        label: "Learn chess",
        href: "/learn",
      },
    ],
  },
  {
    slug: "rook-behind-passed-pawn",
    title: "Rook behind the passed pawn",
    description:
      "A classic rook-endgame rule is to place a rook behind a passed pawn, whether the pawn is yours or your opponent’s.",
    sections: [
      {
        heading: "Core idea",
        body: "Behind your own passer, the rook gains checking and pushing distance as the pawn advances.",
      },
      {
        heading: "Practical use",
        body: "Behind an enemy passer, the rook attacks along the file without losing range as the pawn moves forward.",
      },
      {
        heading: "Common mistake",
        body: "The rule is a guide, not an absolute: king activity, tactical checks and side pawns can override it.",
      },
    ],
    related: [
      {
        label: "Chess terms",
        href: "/chess-terms",
      },
      {
        label: "Learn chess",
        href: "/learn",
      },
    ],
  },
];
export function getChessTerm(slug: string) {
  return CHESS_TERMS.find((item) => item.slug === slug);
}
