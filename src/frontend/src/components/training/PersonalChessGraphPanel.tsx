import { analyzeStructuralPosition } from "@/lib/chess/structural-position-engine";
import type { PersonalChessGraph } from "@/lib/player/personal-chess-graph";
import { Network, Shapes, Waypoints } from "lucide-react";
import { useMemo } from "react";

export function PersonalChessGraphPanel({
  graph,
  activeFen,
}: {
  graph: PersonalChessGraph;
  activeFen?: string | null;
}) {
  const structure = useMemo(() => {
    if (!activeFen) return null;
    try {
      return analyzeStructuralPosition(activeFen);
    } catch {
      return null;
    }
  }, [activeFen]);

  const labels = new Map(graph.nodes.map((node) => [node.id, node.label]));

  return (
    <section
      className="surface-forged rounded-sm p-5"
      data-ocid="training.personal_graph.panel"
    >
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <p className="label-eyebrow">Personal chess graph</p>
          <h2 className="mt-1 font-display text-2xl font-bold uppercase">
            Connect the mistakes to the positions that cause them
          </h2>
          <p className="mt-2 max-w-3xl text-sm text-muted-foreground">
            Deterministic links connect recurring errors, openings, phases and
            structural position fingerprints from your own saved reviews.
          </p>
        </div>
        <div className="rounded-sm border-2 border-border px-3 py-2 font-mono text-xs uppercase text-muted-foreground">
          {graph.totalEvidence} evidence points
        </div>
      </div>

      <div className="mt-4 grid gap-3 lg:grid-cols-3">
        <div className="surface-engraved rounded-sm p-4 lg:col-span-2">
          <div className="flex items-center gap-2">
            <Network className="h-4 w-4 text-primary" aria-hidden="true" />
            <p className="label-eyebrow">Strongest links</p>
          </div>
          <p className="mt-2 text-sm text-muted-foreground">{graph.summary}</p>
          <div className="mt-3 grid gap-2 md:grid-cols-2">
            {graph.strongestLinks.length ? (
              graph.strongestLinks.map((edge) => (
                <div
                  key={`${edge.from}-${edge.to}`}
                  className="rounded-sm border-2 border-border p-3"
                >
                  <p className="font-semibold">
                    {labels.get(edge.from) ?? edge.from} →{" "}
                    {labels.get(edge.to) ?? edge.to}
                  </p>
                  <p className="mt-1 font-mono text-xs text-muted-foreground">
                    weight {edge.weight} · {edge.evidence}
                  </p>
                </div>
              ))
            ) : (
              <p className="text-sm text-muted-foreground">
                Review more games to build reliable links.
              </p>
            )}
          </div>
        </div>

        <div className="surface-engraved rounded-sm p-4">
          <div className="flex items-center gap-2">
            <Waypoints className="h-4 w-4 text-primary" aria-hidden="true" />
            <p className="label-eyebrow">Graph coverage</p>
          </div>
          <div className="mt-3 space-y-2 text-sm">
            {(["pattern", "opening", "phase", "structure"] as const).map(
              (kind) => (
                <div key={kind} className="flex justify-between gap-3">
                  <span className="capitalize text-muted-foreground">
                    {kind}
                  </span>
                  <span className="font-mono font-semibold">
                    {graph.nodes.filter((node) => node.kind === kind).length}
                  </span>
                </div>
              ),
            )}
          </div>
        </div>
      </div>

      {structure ? (
        <div className="mt-4 surface-engraved rounded-sm p-4">
          <div className="flex items-center gap-2">
            <Shapes className="h-4 w-4 text-primary" aria-hidden="true" />
            <p className="label-eyebrow">Active structural fingerprint</p>
          </div>
          <h3 className="mt-2 font-display text-xl font-bold uppercase">
            {structure.familyLabel}
          </h3>
          <div className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <Metric
              label="Open files"
              value={structure.openFiles.join(", ") || "none"}
            />
            <Metric
              label="Pawn islands"
              value={`${structure.pawnIslands.white} / ${structure.pawnIslands.black}`}
            />
            <Metric
              label="Passed pawns"
              value={`${structure.passedPawns.white.length} / ${structure.passedPawns.black.length}`}
            />
            <Metric
              label="King shelter"
              value={`${structure.kingShelter.white} / ${structure.kingShelter.black}`}
            />
          </div>
          {structure.transformationSignals.length ? (
            <p className="mt-3 text-xs text-muted-foreground">
              {structure.transformationSignals.join(" · ")}
            </p>
          ) : null}
        </div>
      ) : null}
    </section>
  );
}

function Metric({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-sm border-2 border-border p-3">
      <p className="label-eyebrow">{label}</p>
      <p className="mt-1 font-mono text-sm font-semibold">{value}</p>
    </div>
  );
}
