import { PageLayout } from "@/components/layout/PageLayout";
import { OPENINGS } from "@/data/openings";
import { useRepertoire } from "@/hooks/use-repertoire";
import { useSeo } from "@/hooks/use-seo";
import {
  breadcrumbNode,
  collectionPageNode,
  itemListNode,
  webPageNode,
} from "@/lib/structured-data";
import { Link } from "@tanstack/react-router";
import { BookMarked, BookOpen, ChevronRight } from "lucide-react";

export function OpeningsPage() {
  const description =
    "Study major chess openings, understand the plans behind the moves, and practice key lines on an interactive board.";
  useSeo(
    {
      title: "Chess openings and interactive opening trainer",
      description,
      path: "/openings",
    },
    [
      webPageNode({ path: "/openings", name: "Chess openings", description }),
      collectionPageNode({
        path: "/openings",
        name: "Chess openings",
        description,
      }),
      itemListNode(
        "/openings",
        OPENINGS.map((opening) => ({
          name: opening.name,
          path: `/openings/${opening.slug}`,
        })),
      ),
      breadcrumbNode([
        { label: "Home", href: "/" },
        { label: "Openings", href: "/openings" },
      ]),
    ],
  );
  const repertoire = useRepertoire();
  const whiteCount = repertoire.entries.filter(
    (entry) => entry.color === "white" || entry.color === "both",
  ).length;
  const blackCount = repertoire.entries.filter(
    (entry) => entry.color === "black" || entry.color === "both",
  ).length;

  return (
    <PageLayout
      eyebrow="Opening foundry"
      title="Chess openings"
      description="Start with the position, not memorized slogans. Each guide pairs a verified move sequence with plans, mistakes, motifs and board practice."
      breadcrumbs={[{ label: "Home", href: "/" }, { label: "Openings" }]}
      width="wide"
    >
      <div className="surface-forged mb-6 flex flex-wrap items-center justify-between gap-4 rounded-sm p-4">
        <div>
          <p className="label-eyebrow">Personal repertoire</p>
          <p className="mt-1 text-sm text-muted-foreground">
            {whiteCount} White line{whiteCount === 1 ? "" : "s"} · {blackCount}{" "}
            Black line{blackCount === 1 ? "" : "s"} saved on this device.
          </p>
        </div>
        <Link
          to="/openings/repertoire"
          className="inline-flex items-center gap-2 rounded-sm border-2 border-border px-3 py-2 font-mono text-xs uppercase tracking-wider hover:bg-secondary"
        >
          <BookMarked className="h-4 w-4 text-primary" /> Open repertoire
        </Link>
      </div>
      <div className="mobile-card-rail grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        {OPENINGS.map((opening) => (
          <article
            key={opening.slug}
            className="surface-engraved flex flex-col rounded-sm p-5"
          >
            <div className="flex items-center justify-between gap-3">
              <BookOpen className="h-5 w-5 text-primary" />
              <span className="font-mono text-[0.625rem] uppercase tracking-wider text-muted-foreground">
                {opening.eco}
              </span>
            </div>
            <h2 className="mt-4 font-display text-xl font-bold uppercase">
              {opening.name}
            </h2>
            <p className="mt-2 flex-1 text-sm text-muted-foreground">
              {opening.summary}
            </p>
            <Link
              to="/openings/$slug"
              params={{ slug: opening.slug }}
              className="mt-5 inline-flex items-center gap-2 font-mono text-xs font-semibold uppercase tracking-wider text-primary hover:underline"
            >
              Study & practice <ChevronRight className="h-4 w-4" />
            </Link>
          </article>
        ))}
      </div>
    </PageLayout>
  );
}
