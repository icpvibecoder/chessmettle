import { PageLayout } from "@/components/layout/PageLayout";
import { useSeo } from "@/hooks/use-seo";
import { breadcrumbNode, webPageNode } from "@/lib/structured-data";
import { Link } from "@tanstack/react-router";
const RULES = [
  [
    "Castling",
    "/learn/how-castling-works",
    "When the king and rook may castle, and which attacked squares matter.",
  ],
  [
    "En passant",
    "/learn/what-is-en-passant",
    "The timing and geometry of the special pawn capture.",
  ],
  [
    "Promotion",
    "/learn/pawn-promotion-rules",
    "Legal promotion pieces and practical underpromotion.",
  ],
  [
    "Check and checkmate",
    "/learn/check-vs-checkmate",
    "The legal ways to answer check and when the game ends.",
  ],
  [
    "Stalemate",
    "/learn/what-is-stalemate",
    "Why no legal move without check is a draw.",
  ],
  [
    "Threefold repetition",
    "/learn/threefold-repetition",
    "What must repeat for a position to count as the same.",
  ],
  [
    "Fifty-move rule",
    "/learn/fifty-move-rule",
    "How the halfmove count interacts with captures and pawn moves.",
  ],
  [
    "Insufficient material",
    "/learn/insufficient-material",
    "Common material sets where checkmate cannot be forced.",
  ],
  [
    "King captures",
    "/learn/can-king-capture-a-piece",
    "When the king may capture safely.",
  ],
  [
    "Castling through check",
    "/learn/can-you-castle-through-check",
    "The transit-square rule that causes frequent confusion.",
  ],
] as const;
export function ChessRulesPage() {
  useSeo(
    {
      title: "Chess rules reference",
      description:
        "A practical ChessMettle reference to castling, en passant, promotion, checkmate, stalemate, repetition and draw rules.",
      path: "/chess-rules",
    },
    [
      webPageNode({
        path: "/chess-rules",
        name: "Chess rules reference",
        description:
          "A practical reference to the rules that most often decide real games.",
      }),
      breadcrumbNode([
        { label: "Home", href: "/" },
        { label: "Chess rules", href: "/chess-rules" },
      ]),
    ],
  );
  return (
    <PageLayout
      eyebrow="Reference"
      title="Chess rules"
      description="Use one canonical lesson for each rule. ChessMettle links to the existing detailed explanation instead of publishing duplicate pages for the same search intent."
      breadcrumbs={[{ label: "Home", href: "/" }, { label: "Chess rules" }]}
    >
      <div className="grid gap-4 md:grid-cols-2">
        {RULES.map(([title, href, desc]) => {
          const slug = href.replace("/learn/", "");
          return (
            <Link
              key={href}
              to="/learn/$slug"
              params={{ slug }}
              className="surface-forged rounded-sm p-5 hover:border-primary"
            >
              <h2 className="font-display text-xl font-bold uppercase">
                {title}
              </h2>
              <p className="mt-2 text-sm leading-6 text-muted-foreground">
                {desc}
              </p>
            </Link>
          );
        })}
      </div>
    </PageLayout>
  );
}
