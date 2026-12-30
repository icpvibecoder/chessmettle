import type {
  PlayerIntelligenceModel,
  SkillNode,
} from "@/lib/player/player-intelligence";
import { BrainCircuit, TrendingDown, TrendingUp } from "lucide-react";

function Trend({ value }: { value: SkillNode["trend"] }) {
  if (value === "up")
    return (
      <span className="inline-flex items-center gap-1 text-success">
        <TrendingUp className="h-3 w-3" /> up
      </span>
    );
  if (value === "down")
    return (
      <span className="inline-flex items-center gap-1 text-destructive">
        <TrendingDown className="h-3 w-3" /> down
      </span>
    );
  return <span>stable</span>;
}

export function PlayerIntelligencePanel({
  model,
}: { model: PlayerIntelligenceModel }) {
  const hasEvidence = model.skills.some((skill) => skill.evidence > 0);
  return (
    <section
      className="surface-forged rounded-sm p-5"
      data-ocid="training.player_model.panel"
    >
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <BrainCircuit className="h-6 w-6 text-primary" aria-hidden="true" />
            <p className="label-eyebrow">Player intelligence</p>
          </div>
          <h2 className="mt-2 font-display text-2xl font-bold uppercase">
            Your chess fingerprint
          </h2>
          <p className="mt-2 max-w-3xl text-sm text-muted-foreground">
            A deterministic skill graph built from your private reviews, saved
            mistakes and training outcomes. Scores are evidence summaries, not
            Elo estimates.
          </p>
        </div>
        <div className="surface-engraved rounded-sm px-4 py-3 text-center">
          <p className="label-eyebrow">Mastery</p>
          <p className="font-display text-3xl font-bold">
            {model.mastery ?? "—"}
          </p>
          <p className="font-mono text-[0.625rem] uppercase text-muted-foreground">
            {model.reviewedGames} reviewed games
          </p>
        </div>
      </div>

      <div className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
        {model.skills.map((skill) => (
          <article key={skill.id} className="surface-engraved rounded-sm p-3">
            <div className="flex items-start justify-between gap-2">
              <p className="font-display text-sm font-semibold uppercase">
                {skill.label}
              </p>
              <span className="font-display text-xl font-bold">
                {skill.score ?? "—"}
              </span>
            </div>
            <div className="mt-2 h-1.5 overflow-hidden rounded bg-background">
              <div
                className="h-full bg-primary"
                style={{ width: `${skill.score ?? 0}%` }}
              />
            </div>
            <p className="mt-2 font-mono text-[0.625rem] uppercase text-muted-foreground">
              {skill.evidence > 0 ? (
                <>
                  {skill.confidence} confidence · {skill.evidence} evidence ·{" "}
                  <Trend value={skill.trend} />
                </>
              ) : (
                "Not enough evidence yet"
              )}
            </p>
          </article>
        ))}
      </div>

      <div className="mt-5 grid gap-4 lg:grid-cols-[1.2fr_1fr]">
        <div className="surface-engraved rounded-sm p-4">
          <p className="label-eyebrow">Error fingerprint</p>
          <p className="mt-2 text-sm leading-6">{model.fingerprint.summary}</p>
          {model.fingerprint.timeSignal ? (
            <p className="mt-2 text-sm text-muted-foreground">
              {model.fingerprint.timeSignal}
            </p>
          ) : null}
          {hasEvidence ? (
            <div className="mt-4 grid gap-2 sm:grid-cols-2">
              <div className="rounded-sm border border-border p-3">
                <p className="label-eyebrow">Conversion risk</p>
                <p className="mt-1 font-display text-xl font-bold">
                  {model.fingerprint.conversionRisk}/100
                </p>
              </div>
              <div className="rounded-sm border border-border p-3">
                <p className="label-eyebrow">Defensive risk</p>
                <p className="mt-1 font-display text-xl font-bold">
                  {model.fingerprint.defensiveRisk}/100
                </p>
              </div>
            </div>
          ) : (
            <p className="mt-4 text-sm text-muted-foreground">
              Complete a review or training task before ChessMettle estimates
              personal risks.
            </p>
          )}
        </div>
        <div className="surface-engraved rounded-sm p-4">
          <p className="label-eyebrow">Current priorities</p>
          {model.priorities.length ? (
            <ol className="mt-3 space-y-3">
              {model.priorities.map((skill, index) => (
                <li key={skill.id} className="flex gap-3">
                  <span className="font-display text-2xl font-bold text-primary">
                    {index + 1}
                  </span>
                  <div>
                    <p className="font-display font-semibold uppercase">
                      {skill.label} · {skill.score ?? "—"}/100
                    </p>
                    <p className="mt-1 text-xs text-muted-foreground">
                      {skill.detail}
                    </p>
                  </div>
                </li>
              ))}
            </ol>
          ) : (
            <p className="mt-3 text-sm text-muted-foreground">
              Analyze a few games and complete training positions to establish
              evidence-backed priorities.
            </p>
          )}
        </div>
      </div>
    </section>
  );
}
