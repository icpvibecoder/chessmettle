import { PageLayout } from "@/components/layout/PageLayout";
import { useSeo } from "@/hooks/use-seo";
import {
  breadcrumbNode,
  collectionPageNode,
  itemListNode,
  webPageNode,
} from "@/lib/structured-data";
import { Link } from "@tanstack/react-router";
const LINKS = [
  [
    "Chess rules",
    "/chess-rules",
    "Canonical answers to recurring rules questions.",
  ],
  [
    "Chess terms",
    "/chess-terms",
    "Definitions for practical strategy and tactics language.",
  ],
  [
    "Chess datasets",
    "/data",
    "Opening, pawn-structure, tactical-motif and endgame reference datasets with versioning and methodology.",
  ],
  [
    "Pawn structures",
    "/pawn-structures",
    "Practical plans, pawn breaks, piece placement and common errors by structure family.",
  ],
  [
    "Research notes",
    "/research",
    "Transparent notes on position similarity, engine confidence, training transfer and local-first analysis.",
  ],
  [
    "Analysis methodology",
    "/how-chessanvil-analysis-works",
    "How Stockfish scores and move classifications are produced.",
  ],
  ["Tools", "/tools", "FEN, PGN, rating, board and notation utilities."],
  [
    "Model games",
    "/games",
    "Short interactive studies with original commentary.",
  ],
] as const;
export function ResourcesPage() {
  useSeo(
    {
      title: "ChessMettle chess resources",
      description:
        "Chess rules, glossary, pawn structures, downloadable datasets, research notes, tools, model studies and analysis methodology in one reference hub.",
      path: "/resources",
    },
    [
      webPageNode({
        path: "/resources",
        name: "ChessMettle chess resources",
        description: "Reference hubs, tools, datasets and learning archives.",
      }),
      collectionPageNode({
        path: "/resources",
        name: "ChessMettle chess resources",
        description: "Reference hubs, tools, datasets and learning archives.",
      }),
      itemListNode(
        "/resources",
        LINKS.map(([name, path]) => ({ name, path })),
      ),
      breadcrumbNode([
        { label: "Home", href: "/" },
        { label: "Resources", href: "/resources" },
      ]),
    ],
  );
  return (
    <PageLayout
      eyebrow="Reference hub"
      title="Chess resources"
      description="Use the resource hub to move between rules, terminology, tools, datasets and model studies without hunting through unrelated pages."
      breadcrumbs={[{ label: "Home", href: "/" }, { label: "Resources" }]}
    >
      <div className="mobile-card-rail grid gap-4 md:grid-cols-2">
        {LINKS.map(([title, href, desc]) => (
          <Link
            key={href}
            to={href}
            className="surface-forged rounded-sm p-5 hover:border-primary"
          >
            <h2 className="font-display text-xl font-bold uppercase">
              {title}
            </h2>
            <p className="mt-2 text-sm text-muted-foreground">{desc}</p>
          </Link>
        ))}
      </div>
    </PageLayout>
  );
}
