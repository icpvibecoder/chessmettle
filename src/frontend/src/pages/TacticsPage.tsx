import { PageLayout } from "@/components/layout/PageLayout";
import { TACTICS } from "@/data/tactics";
import { useSeo } from "@/hooks/use-seo";
import {
  breadcrumbNode,
  collectionPageNode,
  itemListNode,
  webPageNode,
} from "@/lib/structured-data";
import { Link } from "@tanstack/react-router";
import { Crosshair } from "lucide-react";

export function TacticsPage() {
  useSeo(
    {
      title: "Chess tactics: patterns and practice",
      description:
        "Train forks, pins, skewers, deflection, zwischenzug, mating nets and other tactical patterns with diagrams and interactive recognition drills.",
      path: "/tactics",
    },
    [
      webPageNode({
        path: "/tactics",
        name: "Chess tactics",
        description:
          "Practical tactical pattern guides linked to puzzles and training.",
      }),
      collectionPageNode({
        path: "/tactics",
        name: "Chess tactics",
        description:
          "Practical tactical pattern guides linked to puzzles and training.",
      }),
      itemListNode(
        "/tactics",
        TACTICS.map((tactic) => ({
          name: tactic.title,
          path: `/tactics/${tactic.slug}`,
        })),
      ),
      breadcrumbNode([
        { label: "Home", href: "/" },
        { label: "Tactics", href: "/tactics" },
      ]),
    ],
  );
  return (
    <PageLayout
      eyebrow="Pattern work"
      title="Chess tactics"
      description="Learn the geometry first, then use puzzles to make the pattern automatic. Every guide explains recognition, why the tactic works, defensive ideas and a position drill."
      breadcrumbs={[{ label: "Home", href: "/" }, { label: "Tactics" }]}
    >
      <div className="mobile-card-rail grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        {TACTICS.map((tactic) => (
          <Link
            key={tactic.slug}
            to="/tactics/$slug"
            params={{ slug: tactic.slug }}
            className="surface-forged rounded-sm p-5 hover:border-primary"
          >
            <Crosshair className="h-5 w-5 text-primary" />
            <h2 className="mt-3 font-display text-xl font-bold uppercase">
              {tactic.title}
            </h2>
            <p className="mt-2 text-sm leading-6 text-muted-foreground">
              {tactic.description}
            </p>
          </Link>
        ))}
      </div>
      <Link
        to="/puzzles"
        className="mt-7 inline-flex rounded-sm bg-primary px-4 py-2 font-mono text-xs font-semibold uppercase text-primary-foreground"
      >
        Start tactical practice
      </Link>
    </PageLayout>
  );
}
