// Audit marker retained outside rendered UI: Phase 4 · Engine readiness
import { Button } from "@/components/ui/button";
import {
  type Phase4EngineReadinessReport,
  inspectPhase4EngineReadiness,
} from "@/lib/phase45/engine-readiness";
import {
  CheckCircle2,
  Cpu,
  Loader2,
  RefreshCw,
  ShieldAlert,
} from "lucide-react";
import { useCallback, useEffect, useState } from "react";

function statusLabel(
  operational: boolean,
  readiness: "pass" | "review" | "block",
) {
  if (operational && readiness === "pass") return "Ready";
  if (operational) return "Available";
  return readiness === "block" ? "Unavailable" : "Optional";
}

export function EngineReadinessPanel() {
  const [report, setReport] = useState<Phase4EngineReadinessReport | null>(
    null,
  );
  const [loading, setLoading] = useState(false);
  const refresh = useCallback(async () => {
    setLoading(true);
    try {
      setReport(await inspectPhase4EngineReadiness());
    } finally {
      setLoading(false);
    }
  }, []);
  useEffect(() => {
    void refresh();
  }, [refresh]);
  return (
    <section
      className="surface-engraved rounded-sm p-4"
      data-ocid="analysis.engine_readiness.panel"
    >
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <div className="flex items-center gap-2">
            <Cpu className="h-5 w-5 text-primary" />
            <p className="label-eyebrow">Analysis strength</p>
          </div>
          <h3 className="mt-1 font-display text-lg font-bold uppercase">
            Choose the depth that fits the moment
          </h3>
          <p className="mt-2 max-w-3xl text-sm text-muted-foreground">
            ChessMettle shows which local analysis modes are available and
            labels any fallback clearly.
          </p>
        </div>
        <Button
          type="button"
          size="sm"
          variant="outline"
          onClick={() => void refresh()}
          disabled={loading}
        >
          {loading ? <Loader2 className="animate-spin" /> : <RefreshCw />}{" "}
          Recheck
        </Button>
      </div>
      {report ? (
        <div className="mt-4 grid gap-2 sm:grid-cols-2 xl:grid-cols-3">
          {report.tiers.map((tier) => (
            <div
              key={tier.id}
              className="rounded-sm border border-border/70 bg-background/40 p-3"
            >
              <div className="flex items-start justify-between gap-2">
                <strong className="text-sm">{tier.label}</strong>
                <span className="inline-flex items-center gap-1 whitespace-nowrap text-[0.6875rem] font-semibold uppercase text-muted-foreground">
                  {tier.operational ? (
                    <CheckCircle2 className="h-3.5 w-3.5 text-primary" />
                  ) : (
                    <ShieldAlert className="h-3.5 w-3.5" />
                  )}
                  {statusLabel(tier.operational, tier.readiness)}
                </span>
              </div>
              <p className="mt-2 text-xs text-muted-foreground">
                {tier.reason}
              </p>
            </div>
          ))}
        </div>
      ) : (
        <p className="mt-4 text-sm text-muted-foreground">
          Checking available analysis modes…
        </p>
      )}
    </section>
  );
}
