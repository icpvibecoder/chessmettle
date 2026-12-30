export interface LearnArticle {
  slug: string;
  title: string;
  description: string;
  intro: string;
  sections: { heading: string; body: string }[];
  related: { label: string; href: string }[];
  faqs?: { q: string; a: string }[];
  examples?: { fen: string; caption: string; note?: string }[];
}

export const LEARN_ARTICLES: LearnArticle[] = [
  {
    slug: "how-castling-works",
    title: "How Castling Works in Chess: Complete Rules & Common Mistakes",
    description:
      "Complete guide to castling rules: kingside and queenside, the three attacked-square conditions, when it is illegal, and practical opening tips.",
    intro:
      "Castling is the only standard chess move that moves two pieces at once. The king moves two squares toward a rook; that rook crosses to the square beside the king.",
    sections: [
      {
        heading: "When castling is legal",
        body: "The king and the chosen rook must not have moved earlier in the game. Every square between them must be empty. The king may not be in check, cross an attacked square, or finish on an attacked square.",
      },
      {
        heading: "What does not matter",
        body: "The rook may be attacked. Squares the rook crosses may also be attacked. Only the king's starting square, transit square and destination are relevant to the attacked-square test.",
      },
      {
        heading: "Why the move matters",
        body: "Castling usually does two jobs: it removes the king from the exposed centre and brings a rook toward a central file. That is why delaying castling can make otherwise harmless opening moves tactically dangerous.",
      },
    ],
    related: [
      { label: "Play against the computer", href: "/play/computer" },
      { label: "Study openings", href: "/openings" },
    ],
  },
  {
    slug: "what-is-stalemate",
    title: "What Is Stalemate in Chess? Rules, Examples & How to Avoid It",
    description:
      "Stalemate is a draw when the player to move has no legal move and is not in check. Learn the exact rules, how it differs from checkmate, common endgame traps, and practical ways to avoid or force it.",
    intro:
      "Stalemate occurs when the player to move has no legal move but is not in check. The game ends immediately as a draw. It is one of the most important practical endgame resources and one of the most frequent reasons strong players throw away winning positions.",
    sections: [
      {
        heading: "Stalemate versus checkmate",
        body: "In checkmate the king is attacked and no legal reply exists. In stalemate the king is not attacked, yet every possible move is illegal. That single distinction changes the result from a win to a draw. The defender does not need to capture the last attacking piece; the absence of any legal move is enough.",
      },
      {
        heading: "Why winning players miss it",
        body: "A large material advantage can remove too many squares from the defending king. Before every forcing move in a simple ending, check whether the opponent will still have at least one legal move if you are not giving check. Common patterns include queen endings where the queen takes the last pawn and simultaneously covers every flight square, or rook endings where the rook is placed too close to the enemy king.",
      },
      {
        heading: "Defensive value and practical technique",
        body: "A losing side may deliberately aim for a stalemate net by giving away its remaining movable pieces or forcing the opponent into a position where any capture creates stalemate. Recognizing that resource is a practical endgame skill. When you are winning, keep the opponent with at least one legal pawn or piece move until you can safely deliver mate or force a winning trade.",
      },
      {
        heading: "Common stalemate patterns",
        body: "King and queen versus king: the queen is placed on the edge rank or file next to the king without giving check. King and rook versus king: the rook is left on the seventh rank with the enemy king on the eighth and no flight squares. Two bishops or knight and bishop mates also have classic stalemate traps if the mating net is closed one move too early.",
      },
    ],
    faqs: [
      { q: "What is stalemate in chess?", a: "Stalemate is a draw that occurs when the player to move has no legal move and is not in check." },
      { q: "Is stalemate the same as checkmate?", a: "No. Checkmate is a win because the king is attacked. Stalemate is a draw because the king is not attacked." },
      { q: "How do you avoid stalemate?", a: "Keep the opponent with at least one legal move until you can safely force mate. Avoid taking the last pawn or piece if it removes every flight square without giving check." },
    ],
    related: [
      { label: "Train endgames", href: "/endgames" },
      { label: "Analyze a game", href: "/analysis" },
    ],
  },
  {
    slug: "can-a-pawn-move-backwards",
    title: "Can a pawn move backwards?",
    description:
      "No. Learn exactly how pawns move, capture, promote and use en passant.",
    intro:
      "A pawn never moves or captures backwards. White pawns move toward rank eight; Black pawns move toward rank one.",
    sections: [
      {
        heading: "Normal movement",
        body: "A pawn advances one square straight ahead if that square is empty. From its starting rank it may advance two squares if both squares are clear.",
      },
      {
        heading: "Captures",
        body: "A pawn captures one square diagonally forward. That difference between moving and capturing is why locked pawn chains behave unlike other pieces.",
      },
      {
        heading: "Promotion and en passant",
        body: "A pawn reaching the last rank must promote, normally to a queen but also legally to a rook, bishop or knight. En passant is a special diagonal capture available immediately after an opposing pawn advances two squares past a square your pawn attacks.",
      },
    ],
    related: [
      { label: "Solve tactical puzzles", href: "/puzzles" },
      { label: "Play computer", href: "/play/computer" },
    ],
  },
  {
    slug: "chess-board-setup",
    title: "Chess board setup",
    description:
      "Set up a chess board correctly: light square on the right, queens on their own colours, and pawns on the second and seventh ranks.",
    intro:
      "Place the board so each player has a light-coloured square at the right-hand corner. From White's side, that square is h1.",
    sections: [
      {
        heading: "Back rank",
        body: "From the a-file to the h-file the pieces are rook, knight, bishop, queen, king, bishop, knight, rook. White's queen begins on d1 and Black's queen on d8: each queen starts on its own colour.",
      },
      {
        heading: "Pawns",
        body: "White's eight pawns fill rank two. Black's eight pawns fill rank seven. No other pieces begin in front of them.",
      },
      {
        heading: "Quick error check",
        body: "If the kings face each other on the e-file, the queens face each other on the d-file, and each player's right-hand corner is light, the board is oriented correctly.",
      },
    ],
    related: [
      { label: "Play computer", href: "/play/computer" },
      { label: "FEN viewer", href: "/tools/fen-viewer" },
    ],
  },
  {
    slug: "chess-notation-basics",
    title: "Chess notation basics",
    description:
      "Read algebraic chess notation: piece letters, captures, checks, castling and promotions.",
    intro:
      "Algebraic notation records a chess game compactly. Every destination square has a file letter a–h and rank number 1–8.",
    sections: [
      {
        heading: "Piece moves",
        body: "King, queen, rook, bishop and knight use K, Q, R, B and N. Pawns use no piece letter. Nf3 means a knight moved to f3; e4 means a pawn moved to e4.",
      },
      {
        heading: "Captures and checks",
        body: "An x marks a capture, so Bxe6 means a bishop captured on e6. A plus sign marks check and # commonly marks checkmate.",
      },
      {
        heading: "Special moves",
        body: "Kingside castling is O-O and queenside castling is O-O-O. Promotion adds the new piece, for example e8=Q. When two identical pieces can reach the same square, file or rank information disambiguates them.",
      },
    ],
    related: [
      { label: "PGN viewer", href: "/tools/pgn-viewer" },
      { label: "Analyze PGN", href: "/analysis" },
    ],
  },
  {
    slug: "what-is-a-fork-in-chess",
    title: "What is a fork in chess?",
    description:
      "Learn how forks attack two or more targets at once and why knights are especially dangerous forking pieces.",
    intro:
      "A fork is a single move that attacks two or more valuable targets at the same time. The defender often cannot save everything.",
    sections: [
      {
        heading: "Knight forks",
        body: "Knights are famous for forks because their attacks cannot be blocked. A knight checking the king while attacking a queen creates a forcing situation: the king must answer the check first.",
      },
      {
        heading: "Pawn and queen forks",
        body: "Pawns can fork pieces diagonally, especially knights and bishops. Queens fork along ranks, files and diagonals, but a queen fork must be checked carefully because the queen itself is valuable.",
      },
      {
        heading: "How to spot one",
        body: "Before moving, scan the squares from which one of your pieces would attack two loose or high-value targets. Defensively, notice when two important pieces can be reached by the same enemy move.",
      },
    ],
    related: [
      { label: "Train tactics", href: "/tactics" },
      { label: "Solve puzzles", href: "/puzzles" },
    ],
  },
  {
    slug: "what-is-a-pin-in-chess",
    title: "What is a pin in chess?",
    description:
      "Understand absolute and relative pins and how to exploit or break them.",
    intro:
      "A pin occurs when moving one piece would expose a more valuable piece behind it to attack.",
    sections: [
      {
        heading: "Absolute pin",
        body: "If the piece behind is the king, the pinned piece cannot legally move when doing so would expose check. This is an absolute pin.",
      },
      {
        heading: "Relative pin",
        body: "If the piece behind is a queen, rook or another valuable target, the pinned piece may legally move, but doing so can lose material. That is a relative pin.",
      },
      {
        heading: "Breaking a pin",
        body: "You can often move the valuable piece, block the line with another piece, attack the pinning piece, or create a stronger threat. A pin is pressure, not automatically a win.",
      },
    ],
    related: [
      { label: "Train tactics", href: "/tactics" },
      { label: "Analyze a position", href: "/analysis" },
    ],
  },
  {
    slug: "king-and-pawn-opposition",
    title: "Opposition in king and pawn endings",
    description:
      "Learn direct opposition and why one square of king placement can decide a pawn ending.",
    intro:
      "Opposition describes a king relationship in which the kings face each other with one square between them and the player not to move often has the useful tempo.",
    sections: [
      {
        heading: "Why it matters",
        body: "Kings cannot move next to one another. Holding opposition can force the enemy king to step aside, allowing your king to penetrate or preventing the opposing king from advancing.",
      },
      {
        heading: "With a pawn",
        body: "In basic king-and-pawn endings, the stronger king usually needs to get in front of its pawn. Opposition helps win the key squares that allow the pawn to advance safely toward promotion.",
      },
      {
        heading: "Do not memorize only the word",
        body: "The exact pawn file, king position and side to move matter. Use the endgame trainer to play the position rather than relying on a slogan.",
      },
    ],
    related: [
      { label: "Opposition trainer", href: "/endgames/opposition" },
      { label: "Endgame hub", href: "/endgames" },
    ],
  },
  {
    slug: "what-is-en-passant",
    title: "What is en passant?",
    description:
      "Understand the special pawn capture, exactly when it is legal, and why the right disappears after one move.",
    intro:
      "En passant is a pawn capture that can occur immediately after an opposing pawn advances two squares and lands beside your pawn.",
    sections: [
      {
        heading: "The trigger",
        body: "Your pawn must already stand on its fifth rank. An opposing pawn then advances two squares from its starting square and finishes next to it.",
      },
      {
        heading: "How the capture works",
        body: "On the very next move, your pawn may capture diagonally onto the square the opposing pawn crossed. The two-square pawn is removed as though it had moved only one square.",
      },
      {
        heading: "Why timing matters",
        body: "If you make any other move first, the en-passant right disappears. It is not a standing option you can save for later.",
      },
    ],
    related: [
      {
        label: "Play computer",
        href: "/play/computer",
      },
      {
        label: "FEN viewer",
        href: "/tools/fen-viewer",
      },
    ],
  },
  {
    slug: "pawn-promotion-rules",
    title: "Pawn Promotion Rules in Chess: Choices, Underpromotion & Examples",
    description:
      "A pawn that reaches the last rank must promote. Learn the legal choices, why underpromotion is sometimes best, and common tactical uses of promotion.",
    intro:
      "A pawn that reaches the farthest rank must promote as part of that move. It cannot remain a pawn.",
    sections: [
      {
        heading: "Legal choices",
        body: "You may promote to a queen, rook, bishop or knight of the same colour. The choice does not depend on whether that piece was previously captured.",
      },
      {
        heading: "More than one queen",
        body: "Promotion can legally give a player two or more queens. The physical board may require an upside-down rook or spare piece, but the chess rule itself has no one-queen limit.",
      },
      {
        heading: "Underpromotion",
        body: "A knight, rook or bishop can be better than a queen when the position demands a specific check, avoids stalemate, or controls a crucial square.",
      },
    ],
    related: [
      {
        label: "Endgame training",
        href: "/endgames",
      },
      {
        label: "Solve puzzles",
        href: "/puzzles",
      },
    ],
  },
  {
    slug: "check-vs-checkmate",
    title: "Check vs Checkmate in Chess: Key Differences Explained",
    description:
      "Clear explanation of check versus checkmate, why one is a threat and the other ends the game, with examples and rules.",
    intro:
      "Check means the king is attacked. Checkmate means the king is attacked and there is no legal move that removes the attack.",
    sections: [
      {
        heading: "Three ways to answer check",
        body: "Depending on the position, you may move the king, capture the checking piece, or block the line of attack. A knight check cannot be blocked.",
      },
      {
        heading: "A move must solve the whole problem",
        body: "A reply is legal only if the king is safe afterward. Creating a threat elsewhere does not matter while your own king remains in check.",
      },
      {
        heading: "Mate ends the game",
        body: "Once checkmate occurs there is no next move and no need to capture the king. The attack itself, combined with the absence of a legal defence, ends the game.",
      },
    ],
    related: [
      {
        label: "Play computer",
        href: "/play/computer",
      },
      {
        label: "Mate puzzles",
        href: "/puzzles",
      },
    ],
    faqs: [
      { q: "What is the difference between check and checkmate?", a: "Check means the king is attacked. Checkmate means the king is attacked and no legal move exists that escapes the attack. Checkmate ends the game." },
      { q: "How do you get out of check?", a: "Move the king to a safe square, capture the checking piece, or interpose a piece between the checker and the king (if the check is not from a knight)." },
    ],
  },
  {
    slug: "threefold-repetition",
    title: "Threefold repetition in chess",
    description:
      "Learn the chess threefold repetition rule, what makes a position identical, how to claim a draw, and when repetition becomes automatic.",
    intro:
      "A threefold repetition concerns positions, not merely repeating the same move names. The same position must occur three times with the same player to move and the same relevant rights.",
    sections: [
      {
        heading: "What must match",
        body: "Piece placement, side to move, castling rights and possible en-passant captures matter. Two boards that look identical may still be legally different if a castling right has changed.",
      },
      {
        heading: "Why players repeat",
        body: "A player may force repetition to escape a worse position, secure a draw, or avoid taking strategic risk when no progress is available.",
      },
      {
        heading: "Practical habit",
        body: "When a position begins repeating, note whether either side has a useful deviation. Engine evaluation alone does not tell you whether repeating is the right tournament decision.",
      },
      {
        heading: "Threefold repetition is normally claimed",
        body: "Under the FIDE Laws of Chess, the game is not automatically drawn the moment a position appears for the third time. The player whose turn it is may claim a draw when the same position has appeared at least three times, or may make a move that will produce the third occurrence and claim in the proper way. Fivefold repetition is an automatic draw. In a real event, follow the arbiter and the competition's rules for making the claim.",
      },
      {
        heading: "A simple repetition example",
        body: "Starting from the normal initial position, the moves 1.Nf3 Nf6 2.Ng1 Ng8 return to the starting position. If the same four-ply cycle is played again — 3.Nf3 Nf6 4.Ng1 Ng8 — the initial position has occurred for the third time, with the same player to move and the same castling and en-passant rights. White can then claim a draw. The repeated position, not the repeated move sequence by itself, is what matters.",
      },
      {
        heading: "Repetition is not always consecutive",
        body: "The three occurrences do not have to follow one another immediately. A game may leave a position, play elsewhere on the board, and later return to the same position. Keep track of the full position state rather than counting only consecutive checks or identical-looking diagrams.",
      },
    ],
    related: [
      {
        label: "Analyze a game",
        href: "/analysis",
      },
      {
        label: "Learn stalemate",
        href: "/learn/what-is-stalemate",
      },
      {
        label: "Fifty-move rule",
        href: "/learn/fifty-move-rule",
      },
    ],
    faqs: [
      { q: "Does threefold repetition automatically end the game?", a: "No. Under the FIDE Laws, a player normally has to claim a draw when the same position has occurred for the third time. Fivefold repetition is an automatic draw." },
      { q: "Do the moves have to repeat in the same order?", a: "No. The moves do not have to be consecutive or follow one repeated sequence. What must recur is the same position with the same player to move and the same relevant possible moves." },
      { q: "Do castling rights matter for threefold repetition?", a: "Yes. If castling rights have changed, the position is not the same for repetition purposes, even if the pieces appear on the same squares." },
    ],
  },
  {
    slug: "fifty-move-rule",
    title: "The fifty-move rule",
    description:
      "Learn how the fifty-move draw counter works and which moves reset it.",
    intro:
      "The fifty-move rule exists to prevent a game continuing indefinitely when neither side makes material progress.",
    sections: [
      {
        heading: "What resets the count",
        body: "Any pawn move or capture resets the halfmove counter. Ordinary king, queen, rook, bishop and knight moves without a capture do not.",
      },
      {
        heading: "Why FEN stores it",
        body: "The fifth field in FEN is the halfmove clock. Analysis tools preserve it because identical piece placement can have a different draw status depending on the counter.",
      },
      {
        heading: "Endgame relevance",
        body: "Long technical endings can approach the limit, especially when mating material exists but conversion is difficult. Exact competition procedures may depend on the ruleset being used.",
      },
    ],
    related: [
      {
        label: "FEN viewer",
        href: "/tools/fen-viewer",
      },
      {
        label: "Endgame hub",
        href: "/endgames",
      },
    ],
  },
  {
    slug: "insufficient-material",
    title: "What is insufficient material?",
    description:
      "Learn the common positions where checkmate is impossible and the game is drawn.",
    intro:
      "A game is drawn for insufficient mating material when no legal sequence can produce checkmate with the material that remains.",
    sections: [
      {
        heading: "Common examples",
        body: "King versus king, king and bishop versus king, and king and knight versus king are standard examples where one side cannot mate by itself.",
      },
      {
        heading: "Do not use piece count alone",
        body: "Some positions with two minor pieces are more subtle. The exact material and legal possibility of mate matter more than a quick count of points.",
      },
      {
        heading: "Why engines and interfaces track it",
        body: "Automatic game-end detection should distinguish a dead position from a merely difficult ending. That prevents players from being asked to continue a game that cannot be won.",
      },
    ],
    related: [
      {
        label: "Endgame hub",
        href: "/endgames",
      },
      {
        label: "Play computer",
        href: "/play/computer",
      },
    ],
  },
  {
    slug: "can-king-capture-a-piece",
    title: "Can the King Capture Pieces in Chess? Rules & Examples",
    description:
      "Yes. Learn exactly when a king can capture an enemy piece, the safety rules that apply, and common situations where the capture is illegal.",
    intro:
      "A king may capture an enemy piece exactly like a one-square king move, provided the destination square is not controlled by the opponent.",
    sections: [
      {
        heading: "Kings cannot meet",
        body: "A king may never move next to the opposing king because each king attacks all adjacent squares.",
      },
      {
        heading: "Look through the captured piece",
        body: "Removing the target can open a rook, bishop or queen line behind it. The destination must still be safe after the capture is completed.",
      },
      {
        heading: "Endgame importance",
        body: "Active king captures are central to pawn and rook endings. Treat the king as a fighting piece once immediate mating threats have disappeared.",
      },
      {
        heading: "Check the square after the capture",
        body: "Imagine the captured piece has been removed before deciding whether the king can land there. Its removal may uncover a rook, bishop or queen behind it. Also check attacks from pawns, knights and the opposing king. A square is unsafe if it is attacked, even when the attacking piece could not legally move because doing so would expose its own king.",
      },
      {
        heading: "Two practical examples",
        body: "A king may capture an undefended pawn beside it when no enemy piece attacks the destination square. It may not capture a pawn that is protected by a bishop, even if the bishop is several squares away. Likewise, a king cannot capture a checking piece if another enemy piece still protects that square. The test is always the resulting position, not the apparent value or distance of the target.",
      },
    ],
    related: [
      {
        label: "Endgame training",
        href: "/endgames",
      },
      {
        label: "Position analyzer",
        href: "/tools/position-analyzer",
      },
    ],
    faqs: [
      { q: "Can the king take pieces in chess?", a: "Yes. A king captures exactly like any other one-square move, but the destination square must not be attacked by the opponent." },
      { q: "Can two kings capture each other?", a: "No. Kings cannot move adjacent to each other, so a king can never capture the opposing king." },
    ],
  },
  {
    slug: "can-you-castle-out-of-check",
    title: "Can You Castle Out of Check? Rules & Common Mistakes",
    description:
      "No. Learn why castling is illegal while in check, which squares are tested, and how the rule is applied in practice.",
    intro:
      "You cannot castle while your king is in check. Castling is legal only if the king begins, crosses and finishes on safe squares.",
    sections: [
      {
        heading: "Starting square",
        body: "If the king is currently attacked, the first castling condition already fails. Castling cannot be used as an escape from check.",
      },
      {
        heading: "Transit square",
        body: "The square the king crosses must not be attacked, even if the final square would be safe.",
      },
      {
        heading: "Rook attacks do not decide it",
        body: "The rook may be attacked and may cross attacked squares. The attacked-square restriction is specifically about the king.",
      },
      {
        heading: "What if you were in check earlier?",
        body: "Being in check earlier in the game does not permanently remove the right to castle. If the check is answered without moving the king, and the chosen rook has also never moved, castling may still be legal later. All the usual conditions must still be satisfied: the path is clear and the king is not in check, does not cross an attacked square, and does not finish on one.",
      },
    ],
    related: [
      {
        label: "Castling guide",
        href: "/learn/how-castling-works",
      },
      {
        label: "Opening study",
        href: "/openings",
      },
    ],
    faqs: [
      { q: "Can you castle while in check?", a: "No. Castling is illegal if the king is currently in check." },
      { q: "Can you castle through check?", a: "No. The king may not cross an attacked square while castling." },
      { q: "Can you castle if you were in check earlier?", a: "Yes, if the earlier check was answered without moving your king, the chosen rook has never moved, and every other castling condition is satisfied." },
    ],
  },
  {
    slug: "can-you-castle-through-check",
    title: "Can you castle through check?",
    description:
      "No. The king may not cross an attacked square while castling, even if the destination itself is safe.",
    intro:
      "Castling is a king move with an extra rook move attached. The king's safety is checked on its start, transit and destination squares.",
    sections: [
      {
        heading: "Kingside example",
        body: "When White castles kingside, e1, f1 and g1 must all satisfy the king-safety conditions. An attack on f1 makes O-O illegal.",
      },
      {
        heading: "Queenside example",
        body: "For White queenside castling, e1, d1 and c1 are the king squares that matter. b1 must be empty for the rook path, but an attack on b1 does not by itself forbid castling.",
      },
      {
        heading: "Check the position, not a slogan",
        body: "Pinned pieces and discovered lines can make attack detection less obvious. Use legal-move validation rather than guessing from piece proximity.",
      },
    ],
    related: [
      {
        label: "Castling guide",
        href: "/learn/how-castling-works",
      },
      {
        label: "Analyze position",
        href: "/analysis",
      },
    ],
  },
  {
    slug: "stalemate-vs-checkmate",
    title: "Stalemate versus checkmate",
    description:
      "Compare the two no-move endings and learn the single question that separates a draw from a win.",
    intro:
      "Both stalemate and checkmate leave the player to move with no legal move. The difference is whether that player's king is currently in check.",
    sections: [
      {
        heading: "Checkmate",
        body: "The king is attacked and every legal response fails. The attacking side wins immediately.",
      },
      {
        heading: "Stalemate",
        body: "The king is not attacked, but every move is illegal. The game is drawn immediately.",
      },
      {
        heading: "Conversion habit",
        body: "When you are winning with a large material advantage, leave the defending king at least one legal square until your mating net is ready.",
      },
    ],
    related: [
      {
        label: "Stalemate guide",
        href: "/learn/what-is-stalemate",
      },
      {
        label: "Basic mating patterns",
        href: "/endgames/basic-mating-patterns",
      },
    ],
  },
  {
    slug: "what-is-a-skewer-in-chess",
    title: "What is a skewer in chess?",
    description:
      "Learn the line-piece tactic that attacks a valuable piece first and wins the piece behind it.",
    intro:
      "A skewer is the reverse shape of a pin: a more valuable piece is attacked in front, and when it moves, a less valuable piece behind becomes exposed.",
    sections: [
      {
        heading: "Typical pieces",
        body: "Queens, rooks and bishops create skewers because they attack along lines. Checks are especially strong because the king must move.",
      },
      {
        heading: "Difference from a pin",
        body: "In a pin the front piece is restrained because something more valuable sits behind it. In a skewer the front piece moves away and reveals the target behind.",
      },
      {
        heading: "How to spot one",
        body: "Look for two enemy pieces on the same rank, file or diagonal, then ask whether a forcing attack on the front piece can expose the rear piece.",
      },
    ],
    related: [
      {
        label: "Tactics hub",
        href: "/tactics",
      },
      {
        label: "Solve puzzles",
        href: "/puzzles",
      },
    ],
  },
  {
    slug: "what-is-a-discovered-attack",
    title: "What is a discovered attack?",
    description:
      "Understand how moving one piece can uncover an attack from another piece behind it.",
    intro:
      "A discovered attack appears when one of your pieces moves out of the line of a rook, bishop or queen, revealing that line piece's attack.",
    sections: [
      {
        heading: "Two threats at once",
        body: "The moving piece may create its own threat while uncovering another. That is why discovered attacks often behave like double attacks.",
      },
      {
        heading: "Discovered check",
        body: "If the uncovered line attacks the king, the move becomes a discovered check. The king must answer the check while the moving piece may be attacking something else.",
      },
      {
        heading: "Preparation",
        body: "Before moving a blocker on a file or diagonal, look behind it. Your own pieces can be hiding useful pressure as well as obstructing one another.",
      },
    ],
    related: [
      {
        label: "Tactics hub",
        href: "/tactics",
      },
      {
        label: "Analyze a game",
        href: "/analysis",
      },
    ],
  },
  {
    slug: "what-is-deflection-in-chess",
    title: "Deflection in chess",
    description:
      "Learn how a defender can be forced away from the square, piece or line it must protect.",
    intro:
      "Deflection is a tactical idea in which a defending piece is lured or forced away from an important duty.",
    sections: [
      {
        heading: "What the defender is doing",
        body: "The target may be guarding mate, protecting a queen, controlling a promotion square or blocking a line. Identify that job before looking for the deflection.",
      },
      {
        heading: "Forcing moves",
        body: "Checks, captures and direct threats are common deflection tools because the defender has fewer alternatives.",
      },
      {
        heading: "Calculate the replacement",
        body: "Winning the defender's attention is useful only if no other piece can take over its job. Always calculate the position after the deflection, not just the first move.",
      },
    ],
    related: [
      {
        label: "Tactics hub",
        href: "/tactics",
      },
      {
        label: "Puzzles",
        href: "/puzzles",
      },
    ],
  },
  {
    slug: "what-is-attraction-in-chess",
    title: "Attraction in chess",
    description:
      "Learn the tactic of drawing a piece onto a square where another combination works.",
    intro:
      "Attraction deliberately pulls an enemy piece, often the king, onto a vulnerable square.",
    sections: [
      {
        heading: "Why the square matters",
        body: "The destination may line the king up with a rook, place a queen on a fork square, or remove a defender from another part of the board.",
      },
      {
        heading: "Sacrifice is common",
        body: "An attractive move may offer material because accepting the sacrifice places the target exactly where the follow-up needs it.",
      },
      {
        heading: "Calculate forced replies",
        body: "Attraction works best when the opponent has little choice. Check whether the target can decline the offer or choose a safer recapture.",
      },
    ],
    related: [
      {
        label: "Tactics hub",
        href: "/tactics",
      },
      {
        label: "Puzzles",
        href: "/puzzles",
      },
    ],
  },
  {
    slug: "removal-of-defender",
    title: "Removal of the defender",
    description:
      "Understand how to eliminate the piece holding a tactical position together.",
    intro:
      "Many combinations work only after one key defender disappears. Removal of the defender attacks that supporting piece directly or forces it away.",
    sections: [
      {
        heading: "Find the overloaded point",
        body: "Ask which enemy piece is the only defender of a mating square, loose piece or promotion route.",
      },
      {
        heading: "Ways to remove it",
        body: "Capture it, exchange it, deflect it, pin it, or force it to answer a threat somewhere else.",
      },
      {
        heading: "Count defenders again",
        body: "After the removal, recalculate the target square. A second defender or tactical counterstrike can change the result.",
      },
    ],
    related: [
      {
        label: "Tactics hub",
        href: "/tactics",
      },
      {
        label: "Analyze",
        href: "/analysis",
      },
    ],
  },
  {
    slug: "back-rank-mate",
    title: "Back-rank mate",
    description:
      "Learn why trapped kings and unguarded back ranks create one of chess's most common mating patterns.",
    intro:
      "A back-rank mate occurs when a rook or queen checks along the final rank while the king's own pawns or pieces remove its escape squares.",
    sections: [
      {
        heading: "The usual warning signs",
        body: "A castled king behind three unmoved pawns, no flight square, and an enemy rook with access to the back rank are the classic ingredients.",
      },
      {
        heading: "Create luft",
        body: "A timely pawn move such as h3 or h6 can create an escape square. The move has a cost, so it should be played because the position needs it, not automatically.",
      },
      {
        heading: "Tactical exploitation",
        body: "Back-rank weakness often wins material even when mate is not immediate. A rook or queen may be unable to defend another piece because moving would allow mate.",
      },
    ],
    related: [
      {
        label: "Tactics hub",
        href: "/tactics",
      },
      {
        label: "Puzzles",
        href: "/puzzles",
      },
    ],
  },
  {
    slug: "what-is-zwischenzug",
    title: "What is zwischenzug?",
    description:
      "Learn the in-between move: a forcing move inserted before an apparently automatic recapture or reply.",
    intro:
      "Zwischenzug means an intermediate move. Instead of making the expected reply immediately, you insert a stronger forcing move first.",
    sections: [
      {
        heading: "Why it works",
        body: "Players often calculate a capture sequence assuming recaptures are automatic. A check, attack or mating threat can change the order and improve the result.",
      },
      {
        heading: "Typical example",
        body: "After your piece is captured, you may have a check that wins the opponent's queen before you recapture the original piece.",
      },
      {
        heading: "Calculation habit",
        body: "Whenever a sequence looks forced, pause before each recapture and scan for checks, captures and threats. Move order is part of tactics.",
      },
    ],
    related: [
      {
        label: "Tactics hub",
        href: "/tactics",
      },
      {
        label: "Analyze",
        href: "/analysis",
      },
    ],
  },
  {
    slug: "what-is-overloading",
    title: "Overloading in chess",
    description:
      "Understand what happens when one defender is responsible for too many important jobs.",
    intro:
      "A piece is overloaded when it cannot continue performing every defensive task assigned to it.",
    sections: [
      {
        heading: "Two duties",
        body: "A queen might guard a back-rank mate and defend a rook at the same time. A forcing move against one duty can make the other collapse.",
      },
      {
        heading: "How to exploit it",
        body: "Attack one protected target with tempo, exchange the overloaded defender, or create a second threat it cannot meet.",
      },
      {
        heading: "Defensive lesson",
        body: "If a single piece is the only reason several weaknesses hold together, simplify the position or add another defender before tactics begin.",
      },
    ],
    related: [
      {
        label: "Tactics hub",
        href: "/tactics",
      },
      {
        label: "Position analyzer",
        href: "/tools/position-analyzer",
      },
    ],
  },
  {
    slug: "what-is-a-passed-pawn",
    title: "What is a passed pawn?",
    description:
      "Learn what makes a pawn passed and why connected and protected passers can dominate an endgame.",
    intro:
      "A passed pawn has no opposing pawn on its own file or adjacent files that can stop it by ordinary pawn movement or capture.",
    sections: [
      {
        heading: "Distance matters",
        body: "A passed pawn close to promotion forces the opponent to devote pieces or king moves to stopping it.",
      },
      {
        heading: "Connected passers",
        body: "Two adjacent passed pawns protect useful advance squares and can become stronger than the sum of their material value.",
      },
      {
        heading: "Do not push automatically",
        body: "Sometimes the pawn is most valuable as a restriction. Advancing too early can give away control or make it easier to blockade.",
      },
    ],
    related: [
      {
        label: "Endgame hub",
        href: "/endgames",
      },
      {
        label: "King and pawn trainer",
        href: "/endgames/king-pawn-vs-king",
      },
    ],
  },
  {
    slug: "isolated-pawn",
    title: "What is an isolated pawn?",
    description:
      "Understand isolated pawns, the squares around them, and why they can be both a weakness and a source of activity.",
    intro:
      "An isolated pawn has no friendly pawn on either adjacent file, so another pawn cannot protect it.",
    sections: [
      {
        heading: "Static weakness",
        body: "Because a piece must often defend it, an isolated pawn can become a long-term target as pieces are exchanged.",
      },
      {
        heading: "Dynamic strength",
        body: "The pawn may control central squares and open files for rooks and bishops. Positions with an isolated queen's pawn often reward active piece play.",
      },
      {
        heading: "Exchange decisions",
        body: "The side playing against the isolated pawn often wants simplification. The side with it usually values activity and attacking chances before the endgame arrives.",
      },
    ],
    related: [
      {
        label: "Learn center control",
        href: "/learn/center-control",
      },
      {
        label: "Analyze",
        href: "/analysis",
      },
    ],
  },
  {
    slug: "doubled-pawns",
    title: "Doubled pawns explained",
    description:
      "Learn why doubled pawns can be weak, when they open useful files, and why structure matters more than appearance.",
    intro:
      "Doubled pawns are two friendly pawns on the same file, usually created by a capture.",
    sections: [
      {
        heading: "Typical weakness",
        body: "They cannot protect each other by moving forward and may create an easy blockade or fixed target.",
      },
      {
        heading: "Possible compensation",
        body: "The capture that creates doubled pawns can open a file, strengthen central control, or give a bishop a useful diagonal.",
      },
      {
        heading: "Judge the whole structure",
        body: "Do not mark doubled pawns as automatically bad. Ask whether they are isolated, whether they control useful squares, and whether the open lines help your pieces.",
      },
    ],
    related: [
      {
        label: "Strategy guides",
        href: "/learn",
      },
      {
        label: "Analyze",
        href: "/analysis",
      },
    ],
  },
  {
    slug: "backward-pawn",
    title: "Backward Pawn in Chess: Definition, Weaknesses & How to Attack It",
    description:
      "Learn to identify a backward pawn, understand the weak square in front of it, and build practical plans to attack or defend this common chess pawn structure.",
    intro:
      "A backward pawn is a pawn that cannot safely advance because the square in front of it is controlled by the opponent, and it lacks support from neighbouring friendly pawns. It is one of the most common structural weaknesses in practical chess.",
    sections: [
      {
        heading: "Clear definition",
        body: "A pawn is backward when it sits on a half-open or open file behind its neighbouring pawns and the square immediately in front of it is firmly controlled by the opponent. The pawn itself is not necessarily attacked yet, but it cannot move forward without being captured or leaving an even weaker square. Classic examples appear on c6, d6, e6 or f6 depending on the structure.",
      },
      {
        heading: "Why a backward pawn is weak",
        body: "The weakness has three parts. First, the pawn often needs permanent piece protection. Second, the square in front of it (the 'hole') becomes an ideal outpost for an enemy knight or a target for heavy pieces. Third, the file in front of the pawn is usually half-open for the opponent, giving rooks a natural highway. Because the pawn cannot advance easily, the weakness is structural and tends to last into the endgame.",
      },
      {
        heading: "How to attack a backward pawn",
        body: "The standard plan is to seize the semi-open file with rooks, fix the pawn, and increase pressure. Place a knight on the hole in front of the pawn if possible. Combine file pressure with pawn breaks that open more lines or force the defender to weaken further. Avoid trading the last attacking piece too early; the threat of the attack is often as useful as the capture itself. Once the pawn falls or is forced to advance under unfavourable conditions, the position usually collapses.",
      },
      {
        heading: "How to play with a backward pawn",
        body: "When you have the backward pawn, your first priority is to keep it defended without tying too many pieces to its protection. Look for pawn breaks that eliminate the weakness (for example c5 or e5 against a backward d-pawn). Trade the opponent's most dangerous attackers, especially rooks on the file. Sometimes the best defence is counterplay on the opposite wing so the opponent cannot concentrate force against the pawn. Never advance the pawn purely to 'get rid of the weakness' if the advance loses material or creates a worse hole.",
      },
      {
        heading: "Typical structures",
        body: "Backward pawns appear in many Sicilian structures, where Black may accept a d6-pawn target in exchange for active piece play and central control. They can also arise in French and Queen's Gambit structures after central exchanges. Do not confuse the term with an isolated pawn: an isolated pawn has no friendly pawns on adjacent files, while a backward pawn is behind its neighbouring pawns and cannot advance safely. The two weaknesses are related, but neither is automatically worse in every position.",
      },
      {
        heading: "Backward pawn versus isolated pawn",
        body: "An isolated pawn has no friendly pawn on either neighbouring file, so it cannot receive pawn support from those files. A backward pawn usually still has friendly pawns on adjacent files, but they have advanced beyond it and cannot protect its next step. In both cases, the exact piece activity matters: an isolated pawn may create open lines and active squares, while a backward pawn may be acceptable if the side can play a timely pawn break or generate threats elsewhere.",
      },
      {
        heading: "Common mistakes",
        body: "Defenders often over-protect the pawn with too many pieces and lose the initiative elsewhere. Attackers sometimes trade their active rooks too soon, allowing the defender to neutralise the file. Another frequent error is advancing the backward pawn without calculating the resulting hole or the opponent's tactical reply. Finally, players mis-evaluate the position by treating every backward pawn as a fatal weakness; with active pieces and a pawn break the structure can be perfectly playable.",
      },
      {
        heading: "Concrete examples",
        body: "Example 1 (Sicilian structure): After 1.e4 c5 2.Nf3 d6 3.d4 cxd4 4.Nxd4 Nf6 5.Nc3 a6, Black's d6-pawn is often backward on the half-open d-file. White's plan includes Rd1, sometimes Be3 and Qd2, and pressure against d6. Black counters with ...e5 or queenside activity. FEN after a typical setup: rnbqkb1r/1p2pppp/p2p1n2/8/3NP3/2N5/PPP2PPP/R1BQKB1R w KQkq - 0 6.\n\nExample 2 (French-style): Black has pawns on d5, e6, f7 with a backward e-pawn after a central exchange. White places a rook on the e-file and a knight on d4 or f4. Black must decide whether to play ...f6 or seek counterplay with ...c5.\n\nExample 3 (endgame): A pure rook endgame with a backward pawn on c6 against a half-open c-file. The defender's king must stay close while the attacker doubles rooks or creates a second weakness on the kingside. Precise calculation of pawn races and rook activity decides the result.",
      },
    ],
    related: [
      { label: "Open and semi-open files", href: "/learn/open-file" },
      { label: "Isolated pawn", href: "/learn/isolated-pawn" },
      { label: "Pawn structures hub", href: "/pawn-structures" },
      { label: "Analyze a position", href: "/analysis" },
      { label: "Position analyzer tool", href: "/tools/position-analyzer" },
    ],
    faqs: [
      { q: "What is a backward pawn in chess?", a: "A backward pawn is a pawn that cannot safely advance because the square in front of it is controlled by the opponent and it lacks support from neighbouring friendly pawns. It is usually a long-term structural weakness." },
      { q: "Why is a backward pawn weak?", a: "It requires constant piece protection, leaves a hole on the square in front of it, and gives the opponent a half-open file for rook pressure. The weakness tends to persist into the endgame." },
      { q: "How do you attack a backward pawn?", a: "Seize the semi-open file with rooks, occupy or control the hole in front of the pawn, and combine the pressure with pawn breaks or piece activity on other parts of the board." },
      { q: "Can a backward pawn be an advantage?", a: "Yes, when the side with the backward pawn gains sufficient piece activity, a strong pawn break, or counterplay elsewhere. Many Sicilian structures are perfectly playable for this reason." },
      { q: "What is the difference between a backward pawn and an isolated pawn?", a: "An isolated pawn has no friendly pawns on adjacent files at all. A backward pawn still has neighbouring pawns, but those neighbours have advanced past it, leaving it unsupported and unable to move safely." },
    ],
    examples: [
      {
        fen: "rnbqkb1r/1p2pppp/p2p1n2/8/3NP3/2N5/PPP2PPP/R1BQKB1R w KQkq - 0 6",
        caption: "Typical Sicilian structure with a backward d6-pawn",
        note: "White can place a rook on the d-file and pressure d6. Black looks for ...e5 or queenside counterplay."
      },
      {
        fen: "r1bq1rk1/pp2ppbp/2np1np1/8/3NP3/2N1B3/PPPQ1PPP/R3KB1R w KQ - 0 9",
        caption: "Backward pawn under piece pressure",
        note: "The d6-pawn is fixed. White's plan includes Rd1 and control of the d-file."
      },
      {
        fen: "8/5k2/4p3/3pPp2/3P1P2/5K2/8/8 w - - 0 1",
        caption: "Endgame with a backward pawn on e6",
        note: "The e6-pawn cannot advance safely. White can target it with the king or create a second weakness."
      }
    ],
  },
  {
    slug: "open-file",
    title: "What is an open file?",
    description:
      "Learn how rooks use files with no pawns and why entry squares matter more than occupying the file alone.",
    intro:
      "An open file contains no pawns of either colour. Rooks and queens can use it as a highway into the opponent's position.",
    sections: [
      {
        heading: "Occupation versus penetration",
        body: "A rook on an open file is useful only if it can reach targets or entry squares. Control of the seventh rank or a weak pawn often gives the file its value.",
      },
      {
        heading: "Double rooks",
        body: "Two rooks can stack on an open file when one rook alone cannot break through.",
      },
      {
        heading: "Contest or avoid",
        body: "If the opponent controls an open file, you may challenge it with a rook, close access to the entry square, or create play somewhere more important.",
      },
    ],
    related: [
      {
        label: "Rooks on seventh",
        href: "/learn/rook-on-seventh-rank",
      },
      {
        label: "Strategy hub",
        href: "/learn",
      },
    ],
  },
  {
    slug: "semi-open-file",
    title: "What is a semi-open file?",
    description:
      "Understand files containing pawns of only one colour and how rooks use them to attack pawn weaknesses.",
    intro:
      "A semi-open file has pawns belonging to one side but none belonging to the other. The side without a pawn often has natural rook pressure down that file.",
    sections: [
      {
        heading: "Target at the end",
        body: "A backward or isolated pawn on the file can become an obvious target for a rook.",
      },
      {
        heading: "King-side pressure",
        body: "In some structures a semi-open file points directly toward a castled king, making heavy-piece pressure more important than winning a pawn.",
      },
      {
        heading: "Coordinate pieces",
        body: "A rook needs support and entry squares. Simply placing it on a semi-open file does not guarantee an invasion.",
      },
    ],
    related: [
      {
        label: "Open files",
        href: "/learn/open-file",
      },
      {
        label: "Analyze",
        href: "/analysis",
      },
    ],
  },
  {
    slug: "chess-outpost",
    title: "What is an outpost in chess?",
    description:
      "Learn why a protected square that enemy pawns cannot challenge can become a permanent home for a piece.",
    intro:
      "An outpost is a strategically useful square, usually in enemy territory, that cannot be attacked by an opposing pawn.",
    sections: [
      {
        heading: "Knights love outposts",
        body: "A knight gains strength when it cannot be chased and attacks important squares from the centre.",
      },
      {
        heading: "Support matters",
        body: "A piece on an outpost is much stronger when a pawn or another piece protects it. An unsupported piece can still be exchanged or attacked by heavier pieces.",
      },
      {
        heading: "Create or deny",
        body: "Pawn exchanges often decide whether an outpost exists. Before advancing a pawn, consider which squares will no longer be controllable by a pawn afterward.",
      },
    ],
    related: [
      {
        label: "Weak squares",
        href: "/learn/weak-squares",
      },
      {
        label: "Strategy hub",
        href: "/learn",
      },
    ],
  },
  {
    slug: "weak-squares",
    title: "Weak squares in chess",
    description:
      "Understand what makes a square weak and why pawn moves can create permanent holes.",
    intro:
      "A weak square is difficult to defend with pawns and can become an entry point for enemy pieces.",
    sections: [
      {
        heading: "Pawns cannot move backward",
        body: "Once a pawn advances, it may permanently stop controlling a square behind or beside it. That is why careless pawn moves can create lasting weaknesses.",
      },
      {
        heading: "A square needs an invader",
        body: "A weakness matters most when the opponent can occupy or attack through it. A theoretical hole on the other side of the board may be irrelevant.",
      },
      {
        heading: "Trade the right piece",
        body: "If one enemy knight is the only piece capable of using a weak square, exchanging that knight can remove the practical problem.",
      },
    ],
    related: [
      {
        label: "Outposts",
        href: "/learn/chess-outpost",
      },
      {
        label: "Position analyzer",
        href: "/tools/position-analyzer",
      },
    ],
  },
  {
    slug: "rook-on-seventh-rank",
    title: "Rook on the seventh rank",
    description:
      "Learn why a rook deep on the opponent's second rank can attack pawns and restrict the king at once.",
    intro:
      "For White, the seventh rank is deep in Black's camp; for Black, the equivalent is the second rank. A rook there can attack several pawns from the side and cut off the king.",
    sections: [
      {
        heading: "Multiple targets",
        body: "Pawns often sit on their original or nearby rank, so one rook can attack more than one of them without changing files.",
      },
      {
        heading: "King restriction",
        body: "A rook on the seventh can confine the enemy king to the back rank, creating mating ideas or simplifying another invasion.",
      },
      {
        heading: "Do not trap the rook",
        body: "An advanced rook needs escape squares. Calculate whether enemy pieces can surround it before grabbing material.",
      },
    ],
    related: [
      {
        label: "Open files",
        href: "/learn/open-file",
      },
      {
        label: "Rook endings",
        href: "/endgames",
      },
    ],
  },
  {
    slug: "king-safety",
    title: "King safety in chess",
    description:
      "Learn how pawn cover, open lines and piece activity determine whether a king is actually safe.",
    intro:
      "King safety is not simply a question of whether you have castled. It depends on the lines around the king, nearby defenders and the opponent's ability to bring attackers.",
    sections: [
      {
        heading: "Pawn cover",
        body: "Moving pawns in front of a castled king creates squares and lines that cannot be restored. Make those moves for a reason.",
      },
      {
        heading: "Count attackers and defenders",
        body: "A direct attack becomes more dangerous when the opponent can bring pieces faster than you can defend or trade them.",
      },
      {
        heading: "Queens change the calculation",
        body: "Many exposed-king positions become harmless after queens are exchanged. Conversely, opening lines with queens on the board can make material considerations secondary.",
      },
    ],
    related: [
      {
        label: "Castling",
        href: "/learn/how-castling-works",
      },
      {
        label: "Analyze",
        href: "/analysis",
      },
    ],
  },
  {
    slug: "piece-development",
    title: "Chess development principles",
    description:
      "Understand why early moves usually bring pieces toward useful squares instead of moving the same piece repeatedly.",
    intro:
      "Development means activating pieces so they participate in the game. In the opening, time is scarce because both sides are racing to control the centre and secure the king.",
    sections: [
      {
        heading: "Develop with purpose",
        body: "Knights and bishops usually want squares where they influence the centre, support pawn breaks or help king safety.",
      },
      {
        heading: "Repeated moves cost time",
        body: "Moving one piece several times can be justified tactically, but each extra move lets the opponent activate another piece.",
      },
      {
        heading: "Development is not a checklist",
        body: "Sometimes a pawn break, queen move or prophylactic move is more urgent. Principles organize thought; concrete threats still come first.",
      },
    ],
    related: [
      {
        label: "Opening hub",
        href: "/openings",
      },
      {
        label: "Tempo",
        href: "/learn/tempo-in-chess",
      },
    ],
  },
  {
    slug: "center-control",
    title: "Controlling the center",
    description:
      "Learn the difference between occupying central squares with pawns and controlling them with pieces.",
    intro:
      "The central squares e4, d4, e5 and d5 influence how easily pieces move from one side of the board to the other.",
    sections: [
      {
        heading: "Occupation",
        body: "A pawn centre can claim space and restrict enemy pieces, but it can also become a target for pawn breaks.",
      },
      {
        heading: "Control from a distance",
        body: "Bishops, knights and even flank pawns can pressure the centre without occupying it. Many openings deliberately invite a broad pawn centre and then attack it.",
      },
      {
        heading: "Ask what the centre enables",
        body: "Central control matters because it creates mobility, space and tactical options. Count useful moves, not just pawns on four squares.",
      },
    ],
    related: [
      {
        label: "Opening hub",
        href: "/openings",
      },
      {
        label: "Development",
        href: "/learn/piece-development",
      },
    ],
  },
  {
    slug: "tempo-in-chess",
    title: "What is a tempo in chess?",
    description:
      "Understand a tempo as one move of time and why forcing the opponent to waste moves can decide an opening or attack.",
    intro:
      "A tempo is a unit of move-time. Gaining a tempo means improving your position while forcing the opponent to spend a move responding or retreating.",
    sections: [
      {
        heading: "Opening value",
        body: "Early development races make tempos especially visible. Attacking an exposed queen while developing a piece can gain useful time.",
      },
      {
        heading: "Endgame value",
        body: "In king and pawn endings, having or losing a move can change the opposition and decide whether a king penetrates.",
      },
      {
        heading: "Not every attack gains time",
        body: "If you attack a piece and it moves to a better square, you may have helped the opponent. Judge the resulting position, not the fact that the piece moved.",
      },
    ],
    related: [
      {
        label: "Development",
        href: "/learn/piece-development",
      },
      {
        label: "Opposition",
        href: "/endgames/opposition",
      },
    ],
  },
  {
    slug: "initiative-in-chess",
    title: "The initiative in chess",
    description:
      "Learn what it means to keep making threats that force the opponent to respond.",
    intro:
      "The initiative belongs to the side that is setting the questions. It is a dynamic advantage: it can disappear if the threats run out.",
    sections: [
      {
        heading: "Forcing moves",
        body: "Checks, captures and direct threats often sustain the initiative because they narrow the opponent's choices.",
      },
      {
        heading: "Material versus time",
        body: "A temporary sacrifice can be justified if it opens lines and keeps the enemy king under continuous pressure, but the attack must remain concrete.",
      },
      {
        heading: "Know when to stop",
        body: "If the opponent has consolidated, continuing to force matters can create weaknesses. Convert the initiative into material, structure or a safer lasting advantage when possible.",
      },
    ],
    related: [
      {
        label: "Analyze",
        href: "/analysis",
      },
      {
        label: "Tactics",
        href: "/tactics",
      },
    ],
  },
  {
    slug: "zugzwang",
    title: "Zugzwang in Chess: Meaning, Examples & How to Use It",
    description:
      "Zugzwang is a position where any legal move worsens your situation. Learn why it appears so often in endgames, classic patterns, and how to force or escape it.",
    intro:
      "Zugzwang occurs when every legal move worsens the position, even though the player might be fine if passing were allowed. It is a central theme of king-and-pawn endings and many pure piece endings.",
    sections: [
      {
        heading: "King and pawn endings",
        body: "Opposition frequently creates zugzwang: one king must step away and give the other king access to a key square.",
      },
      {
        heading: "Piece endings",
        body: "Zugzwang can occur with rooks, bishops or knights when every move abandons a defence or allows penetration.",
      },
      {
        heading: "Tempo reserves",
        body: "A spare pawn move can sometimes avoid zugzwang. Endgame players count these waiting moves before committing the king.",
      },
    ],
    related: [
      {
        label: "Opposition",
        href: "/endgames/opposition",
      },
      {
        label: "Endgame hub",
        href: "/endgames",
      },
    ],
  },
  {
    slug: "triangulation-in-chess",
    title: "Triangulation in chess",
    description:
      "Learn how a king can use three moves to return to a related position while transferring the move to the opponent.",
    intro:
      "Triangulation is a tempo technique most often seen in king and pawn endings. The king takes a three-square route instead of the direct route to alter who must move.",
    sections: [
      {
        heading: "The purpose",
        body: "The goal is not travel; it is move order. Returning to the same strategic relationship with the opponent to move can create zugzwang.",
      },
      {
        heading: "Count legal routes",
        body: "The king needs enough safe squares to make the triangle. Enemy control and pawn moves can change whether the manoeuvre exists.",
      },
      {
        heading: "Use the board",
        body: "This idea is easier to understand by playing the position than by memorizing a definition. Compare the direct king move with the three-move route.",
      },
    ],
    related: [
      {
        label: "Endgame hub",
        href: "/endgames",
      },
      {
        label: "Opposition",
        href: "/endgames/opposition",
      },
    ],
  },
  {
    slug: "rook-endgame-principles",
    title: "Rook endgame principles",
    description:
      "Use activity, king position and pawn structure to make better decisions in the most common technical endings.",
    intro:
      "Rook endings reward activity. A passive rook tied to defence can be worse than being a pawn down with active checking and cutting-off chances.",
    sections: [
      {
        heading: "Activate the rook",
        body: "Look for checks from the side or behind, attacks on loose pawns, and ways to cut the enemy king away from the action.",
      },
      {
        heading: "Rooks behind passed pawns",
        body: "A rook often works well behind a passed pawn, friendly or enemy, because its range increases as the pawn advances.",
      },
      {
        heading: "Know the standard positions",
        body: "Lucena and Philidor patterns are practical reference points. They do not solve every rook ending, but they provide reliable plans in recurring structures.",
      },
    ],
    related: [
      {
        label: "Lucena trainer",
        href: "/endgames/lucena-position",
      },
      {
        label: "Philidor trainer",
        href: "/endgames/philidor-position",
      },
    ],
  },
  {
    slug: "queen-endgame-basics",
    title: "Queen endgame basics",
    description:
      "Learn the priorities of king safety, perpetual checks and passed pawns when queens remain on the board.",
    intro:
      "Queen endings are tactically volatile because checks can come from long distance and a king may never feel fully sheltered.",
    sections: [
      {
        heading: "Check geometry",
        body: "Before pushing a pawn, examine the opponent's checking routes. One extra diagonal can create a perpetual-check mechanism.",
      },
      {
        heading: "Passed pawns",
        body: "A far-advanced passed pawn can force the enemy queen into blockading duty, giving your queen freedom elsewhere.",
      },
      {
        heading: "King centralization is conditional",
        body: "An active king helps when checks are controlled. Walking into the open without a shelter or queen trade can turn a better ending into a draw or loss.",
      },
    ],
    related: [
      {
        label: "Endgame hub",
        href: "/endgames",
      },
      {
        label: "Position analyzer",
        href: "/tools/position-analyzer",
      },
    ],
  },
  {
    slug: "knight-vs-bishop",
    title: "Knight versus bishop",
    description:
      "Compare the strengths of knights and bishops through pawn structure, square colour and the number of targets on the board.",
    intro:
      "Neither minor piece is universally better. Their value changes with the structure and where the important play is happening.",
    sections: [
      {
        heading: "Knights",
        body: "Knights excel on stable outposts and in closed positions where pawns block long diagonals. They can attack squares no sliding piece can reach in one move.",
      },
      {
        heading: "Bishops",
        body: "Bishops gain power in open positions and can influence both wings quickly. A bishop is limited to one colour complex but can switch targets without losing time.",
      },
      {
        heading: "Ask about future pawn breaks",
        body: "The current structure may be closed only temporarily. A coming pawn break can transform which minor piece is more useful.",
      },
    ],
    related: [
      {
        label: "Outposts",
        href: "/learn/chess-outpost",
      },
      {
        label: "Analyze",
        href: "/analysis",
      },
    ],
  },
  {
    slug: "opposite-colored-bishops",
    title: "Opposite-coloured bishops",
    description:
      "Learn why bishops on opposite colours can increase drawing chances in endings but strengthen attacks with queens present.",
    intro:
      "When each side has a bishop on a different colour complex, the bishops cannot directly challenge each other.",
    sections: [
      {
        heading: "Pure endings",
        body: "A defending bishop may blockade pawns on its own colour while the attacking bishop cannot drive it away. This often increases drawing resources.",
      },
      {
        heading: "Attacking positions",
        body: "With queens or rooks still present, opposite-coloured bishops can favour the attacker because one bishop controls squares the other bishop can never contest.",
      },
      {
        heading: "Do not generalize blindly",
        body: "King activity, passed pawns and the number of pawns on both wings still decide many positions. The bishop colour is one feature, not the verdict.",
      },
    ],
    related: [
      {
        label: "Endgame hub",
        href: "/endgames",
      },
      {
        label: "Analyze",
        href: "/analysis",
      },
    ],
  },
  {
    slug: "rook-vs-minor-piece",
    title: "Rook versus minor piece",
    description:
      "Understand the material and positional factors when a rook faces a bishop or knight.",
    intro:
      "A rook is conventionally worth more than a single bishop or knight, but the position can make the exchange advantage easy or difficult to use.",
    sections: [
      {
        heading: "Open lines favour rooks",
        body: "Rooks need files and ranks. In a blocked position with no entry squares, the minor piece can be surprisingly stable.",
      },
      {
        heading: "Pawn count matters",
        body: "The side with the minor piece may have extra pawns as compensation. Passed pawns can restrict the rook and change the practical balance.",
      },
      {
        heading: "Coordinate the king",
        body: "In simplified positions the king helps the rook attack pawns and prevent forks. A rook working alone can spend too many moves chasing targets.",
      },
    ],
    related: [
      {
        label: "Endgame hub",
        href: "/endgames",
      },
      {
        label: "Position analyzer",
        href: "/tools/position-analyzer",
      },
    ],
  },
  {
    slug: "bishop-pair",
    title: "The bishop pair",
    description:
      "Learn why two bishops can be a long-term advantage and when a knight can still outperform them.",
    intro:
      "Two bishops cover both colour complexes and can switch play across an open board quickly.",
    sections: [
      {
        heading: "Open positions",
        body: "As pawn exchanges open diagonals, the bishops gain room and can create threats on opposite wings without relocating slowly.",
      },
      {
        heading: "Keep useful pawns",
        body: "The bishop pair is not a command to trade every pawn. You still need targets and space for the bishops to attack.",
      },
      {
        heading: "Closed exceptions",
        body: "A blocked centre can give a knight stable outposts while one bishop remains trapped behind its own pawns. Evaluate the structure before valuing the pair abstractly.",
      },
    ],
    related: [
      {
        label: "Knight vs bishop",
        href: "/learn/knight-vs-bishop",
      },
      {
        label: "Analyze",
        href: "/analysis",
      },
    ],
  },
  {
    slug: "space-advantage",
    title: "Space advantage in chess",
    description:
      "Understand how advanced pawns can give your pieces more room while restricting the opponent.",
    intro:
      "A space advantage usually comes from controlling more squares in the opponent's half or limiting where their pieces can operate.",
    sections: [
      {
        heading: "Room to manoeuvre",
        body: "With more space, pieces often have several useful squares while the cramped side competes for the same limited routes.",
      },
      {
        heading: "The pawn-chain risk",
        body: "Space is often gained by advancing pawns. Those pawns can become targets if the opponent attacks the base or opens the centre at the right moment.",
      },
      {
        heading: "Do not rush",
        body: "A cramped position is not automatically lost. The defender often wants exchanges, pawn breaks and patience rather than a premature tactical escape.",
      },
    ],
    related: [
      {
        label: "Center control",
        href: "/learn/center-control",
      },
      {
        label: "Opening hub",
        href: "/openings",
      },
    ],
  },
  {
    slug: "prophylaxis-in-chess",
    title: "Prophylaxis in chess",
    description:
      "Learn to ask what your opponent wants before choosing your own improving move.",
    intro:
      "Prophylaxis means anticipating and limiting an opponent's plan rather than reacting after it becomes a direct threat.",
    sections: [
      {
        heading: "Find the next useful move",
        body: "Ask what the opponent would play if they had another turn. That often reveals a pawn break, outpost, file or tactical idea worth addressing.",
      },
      {
        heading: "Do not become passive",
        body: "A prophylactic move should improve your position or prevent something meaningful. Stopping imaginary threats wastes tempos.",
      },
      {
        heading: "Combine plans",
        body: "The strongest moves often do both: improve one of your pieces while making the opponent's intended plan harder to execute.",
      },
    ],
    related: [
      {
        label: "Strategy hub",
        href: "/learn",
      },
      {
        label: "Analyze",
        href: "/analysis",
      },
    ],
  },
  {
    slug: "exchange-good-pieces",
    title: "When to exchange pieces",
    description:
      "Use activity, king safety and endgame structure to decide whether a trade helps rather than following a slogan.",
    intro:
      "Exchanging equal-value pieces changes the position even when the material count stays the same.",
    sections: [
      {
        heading: "Ahead in material",
        body: "Simplification often helps the side with extra material because fewer attacking resources remain, but trading into a bad pawn ending can still be a mistake.",
      },
      {
        heading: "Remove a key defender",
        body: "An exchange can eliminate an active defender, a strong outpost knight or the only piece guarding a weak colour complex.",
      },
      {
        heading: "Keep your best piece",
        body: "Before offering a trade, compare what each piece contributes. Exchanging your active rook for a passive rook may reduce your own pressure more than the material equality suggests.",
      },
    ],
    related: [
      {
        label: "Analyze",
        href: "/analysis",
      },
      {
        label: "Strategy hub",
        href: "/learn",
      },
    ],
  },
  {
    slug: "pawn-breaks",
    title: "Pawn breaks in chess",
    description:
      "Learn how pawn advances challenge a structure, open lines and change which pieces are strong.",
    intro:
      "A pawn break is a pawn advance designed to make contact with the opponent's pawn structure and alter the position.",
    sections: [
      {
        heading: "Open lines",
        body: "A break can open a file for rooks, a diagonal for bishops, or a square for a knight.",
      },
      {
        heading: "Timing",
        body: "The same break can be strong or weak depending on development and king safety. Opening the centre while your own king is exposed may help the opponent more.",
      },
      {
        heading: "Prepare the break",
        body: "Pieces often belong behind a pawn break before it is played. Improve them first so the resulting open lines favour you.",
      },
    ],
    related: [
      {
        label: "Center control",
        href: "/learn/center-control",
      },
      {
        label: "Opening hub",
        href: "/openings",
      },
    ],
  },
  {
    slug: "candidate-moves",
    title: "How to choose candidate moves",
    description:
      "Build a calculation habit by identifying a small set of serious moves before calculating deeply.",
    intro:
      "Candidate moves are the moves worth calculating because they respond to the position's most important tactical and strategic demands.",
    sections: [
      {
        heading: "Start with forcing moves",
        body: "Checks, captures and direct threats deserve attention because they limit the opponent's choices. That does not mean one of them must be best.",
      },
      {
        heading: "Add improving moves",
        body: "If no forcing line works, look for moves that improve your worst piece, prevent the opponent's plan, or prepare a pawn break.",
      },
      {
        heading: "Compare final positions",
        body: "Do not choose a move because its first idea looks attractive. Calculate each candidate far enough to compare the positions that actually result.",
      },
    ],
    related: [
      {
        label: "Analyze",
        href: "/analysis",
      },
      {
        label: "Position analyzer",
        href: "/tools/position-analyzer",
      },
    ],
  },
  {
    slug: "blunder-check",
    title: "The blunder check",
    description:
      "Use a short safety scan before committing a move to reduce one-move tactical errors.",
    intro:
      "A blunder check is a final question asked before moving: what forcing reply does my opponent get after this move?",
    sections: [
      {
        heading: "Checks",
        body: "Look at every legal check the opponent would have. A quiet-looking move may have uncovered a mating line.",
      },
      {
        heading: "Captures",
        body: "Check whether your moved piece, queen or another loose piece becomes capturable.",
      },
      {
        heading: "Threats",
        body: "Finally, scan forks, pins and direct attacks. The habit should be quick enough to use in every serious game.",
      },
    ],
    related: [
      {
        label: "Tactics hub",
        href: "/tactics",
      },
      {
        label: "Analyze",
        href: "/analysis",
      },
    ],
  },
  {
    slug: "loose-pieces",
    title: "Loose pieces drop off",
    description:
      "Learn why undefended pieces create tactical opportunities even when they are not currently attacked.",
    intro:
      "A loose piece is undefended or insufficiently defended. Tactical motifs become much stronger when one of their targets can be captured without a recapture.",
    sections: [
      {
        heading: "Scan after every move",
        body: "When a piece moves, it may leave another piece undefended behind it. Recalculate which pieces are protected.",
      },
      {
        heading: "Fork targets",
        body: "A fork against two defended pieces may achieve nothing; the same fork against a loose queen and rook can decide the game.",
      },
      {
        heading: "Coordination",
        body: "Good piece placement is partly about mutual protection. Pieces that defend one another are harder to attack with tempo.",
      },
    ],
    related: [
      {
        label: "Tactics hub",
        href: "/tactics",
      },
      {
        label: "Blunder check",
        href: "/learn/blunder-check",
      },
    ],
  },
  {
    slug: "minor-piece-outside-pawn-chain",
    title: "Developing bishops outside the pawn chain",
    description:
      "Understand why a bishop is often developed before a central pawn move locks it behind its own structure.",
    intro:
      "A bishop can become restricted when its own pawns occupy squares of the same colour and close the diagonals it needs.",
    sections: [
      {
        heading: "Opening timing",
        body: "In systems such as the London, the dark-squared bishop often comes outside the pawn chain before e3 is played.",
      },
      {
        heading: "Do not develop by routine",
        body: "A bishop outside the chain can itself become a target. Choose a square where it contributes to the centre or king-side plan.",
      },
      {
        heading: "Structure first",
        body: "Ask which pawn moves you expect to make. The future structure tells you which bishop may become bad and whether it should leave early.",
      },
    ],
    related: [
      {
        label: "London System",
        href: "/openings/london-system",
      },
      {
        label: "Opening hub",
        href: "/openings",
      },
    ],
  },
  {
    slug: "when-to-trade-queens",
    title: "When should you trade queens?",
    description:
      "Use king safety, material, initiative and the resulting endgame to decide whether a queen exchange helps.",
    intro:
      "A queen trade usually lowers immediate mating risk, but it can also surrender an attack or enter an unfavourable ending.",
    sections: [
      {
        heading: "When ahead",
        body: "The side with extra material often benefits from reducing tactical counterplay, especially if the resulting endgame is technically sound.",
      },
      {
        heading: "When under attack",
        body: "Offering a queen exchange can neutralize an attack if the opponent cannot avoid it without losing time or material.",
      },
      {
        heading: "Check the recapture",
        body: "The piece that recaptures may improve or worsen the position. A queen trade that damages your pawn structure or activates the enemy king can have hidden costs.",
      },
    ],
    related: [
      {
        label: "King safety",
        href: "/learn/king-safety",
      },
      {
        label: "Endgame hub",
        href: "/endgames",
      },
    ],
  },
  {
    slug: "bishop-on-long-diagonal",
    title: "Bishops on long diagonals",
    description:
      "Learn how bishops control long diagonals, when a fianchetto bishop becomes powerful, and how pawn breaks, exchanges and tactics change its influence.",
    intro:
      "A bishop on b2, g2, b7 or g7 can control a long diagonal that becomes stronger as central pawns are exchanged.",
    sections: [
      {
        heading: "Do not stare through your own pawn",
        body: "A bishop may look powerful while its own central pawn blocks the diagonal. Pawn breaks often decide when the bishop becomes active.",
      },
      {
        heading: "Protect the bishop",
        body: "A fianchetto bishop can be a critical king defender. Trading it may weaken squares around your own king.",
      },
      {
        heading: "Watch the opposite corner",
        body: "Long-range tactics often appear suddenly after one blocking piece moves. Recheck the full diagonal after every central exchange.",
      },
      {
        heading: "How a fianchetto activates the bishop",
        body: "A fianchetto places the bishop on g2 or b2 for White, or g7 or b7 for Black. From there it can influence central squares and the far side of the board without occupying the centre. The bishop's value depends on what lies along the diagonal: a pawn chain may restrict it, while exchanges in the centre can suddenly open its line.",
      },
      {
        heading: "Choose the right pawn break",
        body: "Do not push a central pawn simply to free the bishop. First ask which exchange or break opens the diagonal without conceding a key square or weakening your king. Sometimes the bishop is doing useful defensive work behind the pawn chain and should remain there until the position is ready.",
      },
      {
        heading: "When to exchange a fianchetto bishop",
        body: "A fianchetto bishop can be a major defender of the king, especially when the opponent has a bishop or queen aiming along the same colour complex. Before trading it, assess whether the resulting dark- or light-square weaknesses can be defended. On the other hand, exchanging it may be correct when it removes an important attacker or wins a favourable structural concession.",
      },
      {
        heading: "A practical checklist",
        body: "Trace the diagonal from the bishop to its target. Identify every friendly and enemy blocker, check whether a pawn break can remove one, and look for tactical pins or discovered attacks if the blocker moves. Then compare the bishop's attacking influence with its defensive job near your king.",
      },
    ],
    related: [
      {
        label: "King's Indian",
        href: "/openings/kings-indian-defense",
      },
      {
        label: "King safety",
        href: "/learn/king-safety",
      },
      {
        label: "Analyze",
        href: "/analysis",
      },
    ],
  },
  {
    slug: "rook-lift",
    title: "Rook Lift in Chess: How It Works and When to Use It",
    description:
      "Learn what a rook lift is, why players use it to join an attack, and how to prepare the lift safely. Practical guide with common mistakes.",
    intro:
      "A rook lift usually brings a rook to the third or fourth rank, where it can move sideways toward the enemy king.",
    sections: [
      {
        heading: "Why it works",
        body: "The rook may have no open file leading directly to the king. A lift creates a horizontal route instead.",
      },
      {
        heading: "Prepare the square",
        body: "The lift square must be safe and accessible. Pawn moves often create the rank and protect the rook's entry square.",
      },
      {
        heading: "Do not abandon defence",
        body: "A rook leaving the back rank may stop defending a pawn or mating square. Calculate the opponent's forcing replies before committing it.",
      },
      {
        heading: "A typical rook-lift route",
        body: "A common attacking idea is to move a rook from the back rank to the third rank, then swing it sideways toward the enemy king. For example, a rook may travel to f3 and then across to g3 or h3 when the route is clear and safe. The exact squares depend on the pawn structure; the point is to create a horizontal attacking route when a direct file is unavailable.",
      },
      {
        heading: "Coordinate the rook with other pieces",
        body: "A rook lift is strongest when it arrives with a purpose: supporting a pawn break, joining a queen-and-bishop attack, or adding pressure to a weakened king. If the rook arrives before the other pieces, the opponent may trade it or block the route. Prepare the lift by improving the pieces that will use the open lines it creates.",
      },
      {
        heading: "Check the opponent's counterplay",
        body: "Before lifting, check whether the rook is needed to defend the back rank, a passed pawn or an entry square. Also look for forcing checks, captures and threats against the rook's route. A rook lift is a manoeuvre, not an automatic attacking recipe; it is useful only when the time spent rerouting the rook is justified by the threats it creates.",
      },
    ],
    related: [
      {
        label: "King safety",
        href: "/learn/king-safety",
      },
      {
        label: "Open files",
        href: "/learn/open-file",
      },
      {
        label: "Analyze",
        href: "/analysis",
      },
    ],
    faqs: [
      { q: "What is a rook lift in chess?", a: "A rook lift is a manoeuvre that brings a rook from the back rank to the third or fourth rank so it can swing sideways and join an attack." },
      { q: "When should you use a rook lift?", a: "When there is no open file leading directly to the enemy king and you need a horizontal route for the rook to enter the attack." },
    ],
  },
];

export function getLearnArticle(slug: string): LearnArticle | undefined {
  return LEARN_ARTICLES.find((article) => article.slug === slug);
}
