import { ChessMettleLogo } from "@/components/brand/ChessMettleLogo";
import {
  BrainCircuit,
  CircleDot,
  Crosshair,
  Gauge,
  Network,
  ShieldCheck,
  Sparkles,
} from "lucide-react";

const MRI_METRICS = [
  ["Tactics", 72],
  ["Calculation", 68],
  ["Strategy", 54],
  ["Endgames", 61],
  ["Defense", 49],
  ["Conversion", 63],
  ["Openings", 66],
  ["Positional", 64],
] as const;

export function HeroIntelligencePreview() {
  return (
    <div className="relative min-h-[27rem] overflow-hidden rounded-sm border-2 border-border bg-card p-4 sm:p-6">
      <img
        src="/assets/brand/chessanvil-forge-mark.webp"
        alt=""
        aria-hidden="true"
        width={512}
        height={512}
        className="pointer-events-none absolute -bottom-16 -right-12 h-72 w-72 object-contain opacity-[0.08] sm:h-96 sm:w-96"
      />
      <div
        className="landing-grid absolute inset-0 opacity-30"
        aria-hidden="true"
      />
      <div
        className="absolute -right-12 -top-12 h-48 w-48 rounded-full border border-primary/20"
        aria-hidden="true"
      />
      <div
        className="absolute -right-2 top-10 h-28 w-28 rounded-full border border-accent/20"
        aria-hidden="true"
      />
      <div className="relative z-10 flex items-start justify-between gap-4">
        <div>
          <p className="label-eyebrow text-primary">Live player model</p>
          <p className="mt-2 max-w-[14rem] text-xs leading-5 text-muted-foreground">
            Demonstration data — the real model is built from your own evidence.
          </p>
        </div>
        <span className="text-primary">
          <ChessMettleLogo
            className="h-12 w-12"
            title="ChessMettle intelligence mark"
          />
        </span>
      </div>

      <div className="relative z-10 mt-6 grid gap-3 sm:grid-cols-2">
        <div className="surface-engraved p-4">
          <div className="flex items-center justify-between gap-3">
            <span className="font-mono text-[0.625rem] uppercase tracking-widest text-muted-foreground">
              Chess MRI
            </span>
            <Gauge className="h-4 w-4 text-primary" aria-hidden="true" />
          </div>
          <div
            className="mt-4 flex items-end gap-1"
            aria-label="Demonstration Chess MRI bars"
          >
            {[62, 81, 48, 73, 55, 68, 76, 59].map((value, index) => (
              <span
                key={`demo-metric-${value}`}
                className="w-full border border-primary/30 bg-primary/15"
                style={{ height: `${Math.max(1.4, value / 12)}rem` }}
                title={`Demo metric ${index + 1}: ${value}`}
              />
            ))}
          </div>
          <p className="mt-3 font-display text-lg font-semibold uppercase">
            Recurring pattern detected
          </p>
          <p className="mt-1 text-xs text-muted-foreground">
            Candidate generation falls before defensive errors.
          </p>
        </div>

        <div className="surface-engraved p-4">
          <div className="flex items-center justify-between gap-3">
            <span className="font-mono text-[0.625rem] uppercase tracking-widest text-muted-foreground">
              Meta-Coach
            </span>
            <BrainCircuit className="h-4 w-4 text-primary" aria-hidden="true" />
          </div>
          <ol className="mt-4 space-y-3 text-xs">
            <li className="flex gap-3">
              <span className="font-mono text-primary">01</span>
              <span>Defensive candidate generation</span>
            </li>
            <li className="flex gap-3">
              <span className="font-mono text-primary">02</span>
              <span>Rook-ending conversion</span>
            </li>
            <li className="flex gap-3">
              <span className="font-mono text-primary">03</span>
              <span>Repertoire retention</span>
            </li>
          </ol>
          <div className="mt-4 border-t border-border pt-3 font-mono text-[0.625rem] uppercase tracking-wider text-muted-foreground">
            Priority derived from evidence + training ROI
          </div>
        </div>
      </div>

      <div className="relative z-10 mt-3 grid grid-cols-3 gap-2">
        {[
          ["Evidence", "47"],
          ["Confidence", "High"],
          ["Next review", "Today"],
        ].map(([label, value]) => (
          <div
            key={label}
            className="border border-border bg-background/70 p-3"
          >
            <p className="font-mono text-[0.5625rem] uppercase tracking-wider text-muted-foreground">
              {label}
            </p>
            <p className="mt-1 font-display text-sm font-semibold uppercase">
              {value}
            </p>
          </div>
        ))}
      </div>
      <div
        className="landing-scan-line absolute inset-x-0 top-1/2 h-px bg-primary/60"
        aria-hidden="true"
      />
    </div>
  );
}

export function ChessMriPreview() {
  const points = MRI_METRICS.map(([, value], index) => {
    const angle = (Math.PI * 2 * index) / MRI_METRICS.length - Math.PI / 2;
    const radius = 77 * (value / 100);
    return `${110 + Math.cos(angle) * radius},${110 + Math.sin(angle) * radius}`;
  }).join(" ");

  return (
    <div className="surface-forged rounded-sm p-5" data-ocid="home.mri_preview">
      <div className="flex items-center justify-between gap-3">
        <div>
          <p className="label-eyebrow">Chess MRI</p>
          <h3 className="mt-1 font-display text-xl font-bold uppercase">
            A diagnostic view of your chess
          </h3>
        </div>
        <span className="font-mono text-[0.5625rem] uppercase tracking-wider text-muted-foreground">
          Demo data
        </span>
      </div>
      <div className="mt-4 grid items-center gap-5 md:grid-cols-[14rem_1fr]">
        <svg
          viewBox="0 0 220 220"
          className="mx-auto w-full max-w-[14rem]"
          role="img"
        >
          <title>Demonstration Chess MRI radar</title>
          <desc>
            Eight example skill measurements rendered as a radar polygon. This
            is demonstration data.
          </desc>
          {[28, 52, 77].map((radius) => (
            <circle
              key={radius}
              cx="110"
              cy="110"
              r={radius}
              fill="none"
              stroke="currentColor"
              className="text-border"
            />
          ))}
          {MRI_METRICS.map(([label], index) => {
            const angle =
              (Math.PI * 2 * index) / MRI_METRICS.length - Math.PI / 2;
            return (
              <line
                key={label}
                x1="110"
                y1="110"
                x2={110 + Math.cos(angle) * 82}
                y2={110 + Math.sin(angle) * 82}
                stroke="currentColor"
                className="text-border"
              />
            );
          })}
          <polygon
            points={points}
            className="fill-primary/15 stroke-primary"
            strokeWidth="2"
          />
          <circle cx="110" cy="110" r="3" className="fill-accent" />
        </svg>
        <dl className="grid grid-cols-2 gap-x-4 gap-y-3 text-xs">
          {MRI_METRICS.map(([label, value]) => (
            <div key={label} className="border-b border-border pb-2">
              <dt className="text-muted-foreground">{label}</dt>
              <dd className="mt-1 font-mono font-semibold tabular">
                {value}/100
              </dd>
            </div>
          ))}
        </dl>
      </div>
    </div>
  );
}

export function PersonalGraphPreview() {
  const nodes = [
    [20, 38, 8, "Calculation"],
    [47, 22, 7, "Tactics"],
    [76, 34, 9, "Defense"],
    [32, 72, 6, "Endgames"],
    [64, 73, 8, "Conversion"],
    [88, 63, 5, "Retention"],
  ] as const;
  const edges = [
    [0, 1],
    [0, 2],
    [0, 3],
    [1, 2],
    [2, 4],
    [3, 4],
    [4, 5],
  ] as const;

  return (
    <div
      className="surface-forged rounded-sm p-5"
      data-ocid="home.graph_preview"
    >
      <div className="flex items-center justify-between gap-3">
        <div>
          <p className="label-eyebrow">Personal Chess Graph</p>
          <h3 className="mt-1 font-display text-xl font-bold uppercase">
            Skills connected by evidence
          </h3>
        </div>
        <Network className="h-5 w-5 text-primary" aria-hidden="true" />
      </div>
      <div className="mt-4 grid gap-4 md:grid-cols-[1fr_13rem]">
        <svg
          viewBox="0 0 110 100"
          className="min-h-56 w-full border border-border bg-background/40"
          role="img"
        >
          <title>Demonstration Personal Chess Graph</title>
          <desc>
            Example skill nodes connected by evidence relationships. Node size
            indicates example evidence volume.
          </desc>
          {edges.map(([a, b]) => (
            <line
              key={`${a}-${b}`}
              x1={nodes[a][0]}
              y1={nodes[a][1]}
              x2={nodes[b][0]}
              y2={nodes[b][1]}
              className="stroke-primary/35"
              strokeWidth="1"
            />
          ))}
          {nodes.map(([x, y, radius, label]) => (
            <g key={label}>
              <circle
                cx={x}
                cy={y}
                r={radius}
                className="fill-card stroke-primary"
                strokeWidth="1.5"
              />
              <circle cx={x} cy={y} r="2" className="fill-accent" />
            </g>
          ))}
        </svg>
        <div className="space-y-3 text-xs">
          <p className="font-mono text-[0.5625rem] uppercase tracking-wider text-muted-foreground">
            Demo data
          </p>
          <p>
            <strong>Nodes</strong> represent skills and recurring position
            families.
          </p>
          <p>
            <strong>Edges</strong> represent observed transfer, interference and
            shared evidence.
          </p>
          <p>
            <strong>Confidence</strong> rises as the same relationship survives
            more games and training sessions.
          </p>
        </div>
      </div>
    </div>
  );
}

export function ProductStoryLoop() {
  const items = [
    [CircleDot, "Game evidence"],
    [Crosshair, "Diagnosis"],
    [Network, "Player model"],
    [BrainCircuit, "Training"],
    [ShieldCheck, "New evidence"],
  ] as const;
  return (
    <div
      className="grid gap-2 md:grid-cols-5"
      aria-label="ChessMettle improvement loop"
    >
      {items.map(([Icon, label], index) => (
        <div key={label} className="relative surface-engraved p-4 text-center">
          <Icon className="mx-auto h-5 w-5 text-primary" aria-hidden="true" />
          <p className="mt-2 font-display text-xs font-semibold uppercase tracking-wide">
            {label}
          </p>
          {index < items.length - 1 ? (
            <span
              className="absolute -right-2 top-1/2 z-10 hidden -translate-y-1/2 bg-background px-1 font-mono text-primary md:block"
              aria-hidden="true"
            >
              →
            </span>
          ) : null}
        </div>
      ))}
    </div>
  );
}

export function IntelligenceStack() {
  const stack = [
    "Game evidence",
    "Position DNA",
    "Error Genome",
    "Personal Chess Graph",
    "Chess MRI",
    "PlayerOS",
    "Meta-Coach + Omega",
    "Causal learning",
    "Personal curriculum",
    "Competitive intelligence",
    "Real-game verification",
  ];
  return (
    <div className="overflow-x-auto pb-2" data-ocid="home.intelligence_stack">
      <div className="flex min-w-[72rem] items-stretch gap-2">
        {stack.map((item, index) => (
          <div key={item} className="flex min-w-24 flex-1 items-center gap-2">
            <div className="surface-engraved flex min-h-24 flex-1 flex-col items-center justify-center p-3 text-center">
              {index === 0 ? (
                <Sparkles
                  className="mb-2 h-4 w-4 text-primary"
                  aria-hidden="true"
                />
              ) : null}
              <span className="font-display text-[0.6875rem] font-semibold uppercase leading-4">
                {item}
              </span>
            </div>
            {index < stack.length - 1 ? (
              <span className="font-mono text-primary" aria-hidden="true">
                →
              </span>
            ) : null}
          </div>
        ))}
      </div>
    </div>
  );
}
