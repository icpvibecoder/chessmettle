import type { AnalyzedMove } from "@/lib/chess/analysis";
import { buildConversionDefenseReport } from "@/lib/chess/conversion-defense-lab";
import { ShieldCheck, Trophy } from "lucide-react";
import { useMemo } from "react";

export function ConversionDefensePanel({
  analysis,
}: { analysis: AnalyzedMove[] }) {
  const report = useMemo(
    () => buildConversionDefenseReport(analysis),
    [analysis],
  );
  if (!analysis.length) return null;

  return (
    <section
      className="surface-forged rounded-sm p-5"
      data-ocid="analysis.conversion_defense.panel"
    >
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <p className="label-eyebrow">Conversion & Defense Lab</p>
          <h2 className="mt-1 font-display text-2xl font-bold uppercase">
            Winning technique and defensive resistance
          </h2>
          <p className="mt-2 max-w-3xl text-sm text-muted-foreground">
            {report.summary}
          </p>
        </div>
        <div className="flex gap-2 font-mono text-xs uppercase">
          <span className="rounded-sm border-2 border-border px-3 py-2">
            conversion {report.conversionScore ?? "—"}
          </span>
          <span className="rounded-sm border-2 border-border px-3 py-2">
            defense {report.defenseScore ?? "—"}
          </span>
        </div>
      </div>

      <div className="mt-4 grid gap-4 lg:grid-cols-2">
        <div className="surface-engraved rounded-sm p-4">
          <div className="flex items-center gap-2">
            <Trophy className="h-4 w-4 text-primary" />
            <p className="label-eyebrow">Conversion signals</p>
          </div>
          <div className="mt-3 space-y-2">
            {report.conversion.length ? (
              report.conversion.slice(0, 6).map((item) => (
                <div
                  key={`c-${item.ply}`}
                  className="rounded-sm border-2 border-border p-3"
                >
                  <div className="flex justify-between gap-3">
                    <p className="font-semibold">
                      {item.san} · {item.label}
                    </p>
                    <span className="font-mono text-xs">-{item.lossCp}cp</span>
                  </div>
                  <p className="mt-1 text-xs text-muted-foreground">
                    {item.evidence.join(" · ")}
                  </p>
                </div>
              ))
            ) : (
              <p className="text-sm text-muted-foreground">
                No high-confidence conversion lapse detected.
              </p>
            )}
          </div>
        </div>

        <div className="surface-engraved rounded-sm p-4">
          <div className="flex items-center gap-2">
            <ShieldCheck className="h-4 w-4 text-primary" />
            <p className="label-eyebrow">Defensive resources</p>
          </div>
          <div className="mt-3 space-y-2">
            {report.defense.length ? (
              report.defense.slice(0, 6).map((item) => (
                <div
                  key={`d-${item.ply}`}
                  className="rounded-sm border-2 border-border p-3"
                >
                  <div className="flex justify-between gap-3">
                    <p className="font-semibold">
                      {item.san} · {item.label}
                    </p>
                    <span className="font-mono text-xs">
                      {item.swingCp >= 0 ? "+" : ""}
                      {item.swingCp}cp
                    </span>
                  </div>
                  <p className="mt-1 text-xs text-muted-foreground">
                    {item.evidence.join(" · ")}
                  </p>
                </div>
              ))
            ) : (
              <p className="text-sm text-muted-foreground">
                No high-confidence defensive signal detected.
              </p>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
