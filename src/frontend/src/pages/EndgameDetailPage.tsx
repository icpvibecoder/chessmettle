import { PageLayout } from "@/components/layout/PageLayout";
import { ProductFunnelCta } from "@/components/marketing/ProductFunnelCta";
import { PositionTrainer } from "@/components/training/PositionTrainer";
import { getEndgame } from "@/data/endgames";
import { useSeo } from "@/hooks/use-seo";
import { useTrainingProgress } from "@/hooks/use-training-progress";
import {
  articleNode,
  breadcrumbNode,
  webPageNode,
} from "@/lib/structured-data";
import { Link, useParams } from "@tanstack/react-router";

export function EndgameDetailPage() {
  const { slug = "" } = useParams({ strict: false }) as { slug?: string };
  const endgame = getEndgame(slug);
  const { recordEndgame } = useTrainingProgress();
  useSeo(
    {
      title: endgame
        ? `${endgame.name}: interactive endgame trainer`
        : "Endgame not found",
      description: endgame?.summary ?? "This endgame lesson does not exist.",
      path: `/endgames/${slug}`,
      noindex: !endgame,
      type: "article",
    },
    endgame
      ? [
          webPageNode({
            path: `/endgames/${endgame.slug}`,
            name: endgame.name,
            description: endgame.summary,
          }),
          articleNode({
            path: `/endgames/${endgame.slug}`,
            headline: endgame.name,
            description: endgame.summary,
          }),
          breadcrumbNode([
            { label: "Home", href: "/" },
            { label: "Endgames", href: "/endgames" },
            { label: endgame.name, href: `/endgames/${endgame.slug}` },
          ]),
        ]
      : [],
  );
  if (!endgame)
    return (
      <PageLayout
        title="Endgame not found"
        breadcrumbs={[
          { label: "Home", href: "/" },
          { label: "Endgames", href: "/endgames" },
          { label: "Not found" },
        ]}
      >
        <Link to="/endgames" className="text-primary underline">
          Return to endgames
        </Link>
      </PageLayout>
    );
  return (
    <PageLayout
      eyebrow="Technique"
      title={endgame.name}
      description={endgame.summary}
      breadcrumbs={[
        { label: "Home", href: "/" },
        { label: "Endgames", href: "/endgames" },
        { label: endgame.name },
      ]}
      width="wide"
    >
      <div className="surface-engraved mb-5 rounded-sm p-4">
        <p className="label-eyebrow">Goal</p>
        <p className="mt-2 text-sm">{endgame.goal}</p>
      </div>
      <PositionTrainer
        fen={endgame.fen}
        solution={endgame.solution}
        alternativeSolutions={endgame.alternativeSolutions}
        taskIntent={endgame.intent}
        title={endgame.name}
        onAttempt={(solved) => recordEndgame(endgame.slug, solved)}
      />
      <section className="surface-forged mt-6 rounded-sm p-5">
        <p className="label-eyebrow">Principles to carry forward</p>
        <ul className="mt-3 space-y-2 text-sm text-muted-foreground">
          {endgame.principles.map((item) => (
            <li key={item}>• {item}</li>
          ))}
        </ul>
      </section>
      <ProductFunnelCta
        eyebrow="From reference to retention"
        title="Train this endgame skill"
        body="Move from the public lesson into your private training workspace, where retention, mistakes and later transfer can become part of your ChessMettle evidence."
        label="Train this endgame skill"
        to="/training"
        source="endgame-detail"
      />
    </PageLayout>
  );
}
