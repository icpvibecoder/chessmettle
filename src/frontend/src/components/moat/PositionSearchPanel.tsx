import { Input } from "@/components/ui/input";
import { searchPersonalPositions } from "@/lib/chess/position-dna";
import type { StoredMistake } from "@/lib/training/mistake-library";
import { Search } from "lucide-react";
import { useMemo, useState } from "react";

export function PositionSearchPanel({
  items,
  activeFen,
  onSelect,
}: {
  items: StoredMistake[];
  activeFen: string | null;
  onSelect: (item: StoredMistake) => void;
}) {
  const [query, setQuery] = useState("");
  const [phase, setPhase] = useState<
    "any" | "opening" | "middlegame" | "endgame"
  >("any");
  const results = useMemo(
    () => searchPersonalPositions(items, { query, phase }, activeFen, 10),
    [items, query, phase, activeFen],
  );

  return (
    <section
      className="surface-forged rounded-sm p-5"
      data-ocid="moat.position-search.panel"
    >
      <div className="flex items-start gap-3">
        <Search className="mt-1 h-5 w-5 text-primary" aria-hidden="true" />
        <div className="min-w-0 flex-1">
          <p className="label-eyebrow">Position DNA + Chess Search</p>
          <h2 className="mt-1 font-display text-2xl font-bold uppercase">
            Search your chess memory
          </h2>
          <p className="mt-2 text-sm text-muted-foreground">
            Find private positions by opening, mistake, pawn-structure family,
            phase or similarity to the active training position.
          </p>
          <div className="mt-4 grid gap-3 md:grid-cols-[1fr_180px]">
            <Input
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Search Carlsbad, fork, Sicilian, endgame…"
              aria-label="Search saved chess positions"
            />
            <select
              className="h-10 rounded-sm border-2 border-border bg-background px-3 text-sm"
              value={phase}
              onChange={(event) => setPhase(event.target.value as typeof phase)}
              aria-label="Position phase"
            >
              <option value="any">Any phase</option>
              <option value="opening">Opening</option>
              <option value="middlegame">Middlegame</option>
              <option value="endgame">Endgame</option>
            </select>
          </div>
          <div className="mt-4 grid gap-2 md:grid-cols-2">
            {results.length ? (
              results.map(({ item, dna, score, reasons }) => (
                <button
                  key={item.id}
                  type="button"
                  className="surface-engraved rounded-sm p-3 text-left hover:border-primary"
                  onClick={() => onSelect(item)}
                >
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <p className="font-semibold">{item.patternLabel}</p>
                      <p className="mt-1 text-xs text-muted-foreground">
                        {item.openingName ?? "Unclassified opening"} ·{" "}
                        {dna.structure} · {dna.phase}
                      </p>
                    </div>
                    <span className="font-mono text-xs">{score}</span>
                  </div>
                  <p className="mt-2 text-xs text-muted-foreground">
                    {reasons.length
                      ? reasons.slice(0, 3).join(" · ")
                      : `${Math.round(item.lossCp)}cp · seen ${item.occurrences}×`}
                  </p>
                </button>
              ))
            ) : (
              <p className="text-sm text-muted-foreground">
                No saved positions match these filters yet.
              </p>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
