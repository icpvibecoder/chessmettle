import type { AdaptiveMasteryPlan } from "@/lib/training/adaptive-mastery";
import { Gauge, ListChecks } from "lucide-react";

export function AdaptiveMasteryPanel({ plan }: { plan: AdaptiveMasteryPlan }) {
  return (
    <section className="surface-forged rounded-sm p-5">
      <div className="flex items-start gap-3">
        <Gauge className="mt-0.5 h-6 w-6 text-primary" />
        <div>
          <p className="label-eyebrow">Adaptive Mastery</p>
          <h2 className="mt-1 font-display text-2xl font-bold uppercase">
            Weakness-driven training
          </h2>
          <p className="mt-2 text-sm text-muted-foreground">
            Training priority combines current skill score, repeated error
            evidence and due saved positions.
          </p>
        </div>
      </div>
      <div className="mt-5 grid gap-4 lg:grid-cols-2">
        <div>
          <p className="label-eyebrow">Mastery map</p>
          <div className="mt-2 space-y-2">
            {plan.mastery.slice(0, 6).map((item) => (
              <div key={item.id} className="surface-engraved rounded-sm p-3">
                <div className="flex items-center justify-between gap-3">
                  <p className="font-semibold">{item.label}</p>
                  <span className="font-mono text-xs">
                    {item.score}/100 · P{item.priority}
                  </span>
                </div>
                <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-secondary">
                  <div
                    className="h-full bg-primary"
                    style={{ width: `${Math.max(2, item.score)}%` }}
                  />
                </div>
                <p className="mt-2 text-xs text-muted-foreground">
                  {item.recommendation}
                </p>
              </div>
            ))}
          </div>
        </div>
        <div>
          <div className="flex items-center gap-2">
            <ListChecks className="h-4 w-4 text-primary" />
            <p className="label-eyebrow">Next session</p>
          </div>
          <div className="mt-2 space-y-2">
            {plan.session.length ? (
              plan.session.map((item, index) => (
                <div key={item.id} className="surface-engraved rounded-sm p-3">
                  <p className="font-mono text-[10px] uppercase text-muted-foreground">
                    {index + 1} · {item.kind}
                  </p>
                  <p className="mt-1 font-semibold">{item.title}</p>
                  <p className="mt-1 text-xs text-muted-foreground">
                    {item.detail}
                  </p>
                </div>
              ))
            ) : (
              <p className="text-sm text-muted-foreground">
                No urgent session items. Maintain with one short review.
              </p>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
