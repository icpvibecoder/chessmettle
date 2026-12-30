import type { Phase45Readiness, RegistryArtifact } from "@/lib/phase45/types";

export type Phase45ModelRole =
  | "objective"
  | "alternative-candidate"
  | "human-move"
  | "clock-risk"
  | "personal"
  | "teaching"
  | "learning-outcome"
  | "analysis-controller"
  | "research-comparator";

export interface Phase45ActivationStages {
  acquired: boolean;
  weightsLoaded: boolean;
  runtimeTested: boolean;
  benchmarked: boolean;
  approved: boolean;
}

export interface Phase45ModelEntry extends RegistryArtifact {
  role: Phase45ModelRole;
  providerState:
    | "bundled"
    | "asset-pending"
    | "disabled-unconfigured"
    | "untrained"
    | "research-only"
    | "excluded";
  objectiveAuthority: boolean;
  commercialRelease:
    | "allowed-with-obligations"
    | "pending-licence-review"
    | "excluded";
  activation: Phase45ActivationStages;
  priority?: "primary" | "fallback" | "research";
}

const inactive = (): Phase45ActivationStages => ({
  acquired: false,
  weightsLoaded: false,
  runtimeTested: false,
  benchmarked: false,
  approved: false,
});

export const PHASE45_MODEL_REGISTRY: readonly Phase45ModelEntry[] = [
  {
    id: "stockfish-19-lite",
    task: "objective quick search",
    role: "objective",
    readiness: "pass",
    version: "19.0.0",
    license: "GPL-3.0",
    runtime: "browser WASM single-thread",
    checksum: "see public/assets/stockfish/VENDOR_MANIFEST.json",
    source: "https://github.com/nmrugg/stockfish.js/releases/tag/v19.0.0",
    releaseEligible: true,
    providerState: "bundled",
    objectiveAuthority: true,
    commercialRelease: "allowed-with-obligations",
    activation: {
      acquired: true,
      weightsLoaded: true,
      runtimeTested: true,
      benchmarked: false,
      approved: true,
    },
    priority: "fallback",
    notes: [
      "Existing Quick provider; local same-origin asset with pinned hashes. Full-vs-Lite strength remains a separate Phase 45 benchmark.",
    ],
  },
  {
    id: "stockfish-19-full-single",
    task: "objective deep search",
    role: "objective",
    readiness: "review",
    version: "19.0.0",
    license: "GPL-3.0",
    runtime: "browser WASM single-thread",
    checksum: null,
    source: "https://github.com/nmrugg/stockfish.js/releases/tag/v19.0.0",
    releaseEligible: true,
    providerState: "asset-pending",
    objectiveAuthority: true,
    commercialRelease: "allowed-with-obligations",
    activation: inactive(),
    priority: "primary",
    notes: [
      "Provider code is implemented. Acquire/hash exact full JS/WASM assets and capture live engine-reported EvalFile before runtime approval.",
    ],
  },
  {
    id: "stockfish-19-full-multi",
    task: "objective maximum search",
    role: "objective",
    readiness: "review",
    version: "19.0.0",
    license: "GPL-3.0",
    runtime: "browser WASM pthread/SharedArrayBuffer",
    checksum: null,
    source: "https://github.com/nmrugg/stockfish.js/releases/tag/v19.0.0",
    releaseEligible: true,
    providerState: "asset-pending",
    objectiveAuthority: true,
    commercialRelease: "allowed-with-obligations",
    activation: inactive(),
    priority: "primary",
    notes: [
      "Requires acquired full assets plus deployed COOP/COEP cross-origin isolation, SharedArrayBuffer and live worker evidence. Full-single is the explicit fallback.",
    ],
  },
  {
    id: "lc0-optional",
    task: "alternative candidate generation / optional permitted offline teacher",
    role: "alternative-candidate",
    readiness: "review",
    version: null,
    license: "checkpoint/runtime-specific; verify before activation",
    runtime: "optional external native/GPU provider",
    checksum: null,
    source: "https://lczero.org/play/networks/bestnets/",
    releaseEligible: false,
    providerState: "disabled-unconfigured",
    objectiveAuthority: false,
    commercialRelease: "pending-licence-review",
    activation: inactive(),
    priority: "primary",
    notes: [
      "Select the strongest measured hardware-compatible checkpoint, pin it, smoke-test legal output, and measure contribution. Lc0 values are never averaged with Stockfish centipawns.",
    ],
  },
  ...(["79M", "23M", "5M"] as const).map(
    (size): Phase45ModelEntry => ({
      id: `maia3-${size.toLowerCase()}`,
      task: "rating-conditioned human move likelihood and human sparring",
      role: "human-move",
      readiness: "review",
      version: size,
      license:
        "AGPL-3.0 repository advertised; selected checkpoint obligations must be reverified",
      runtime: "Python/PyTorch UCI upstream; browser conversion unverified",
      checksum: null,
      source: `https://huggingface.co/UofTCSSLab/Maia3-${size}`,
      releaseEligible: false,
      providerState: "disabled-unconfigured",
      objectiveAuthority: false,
      commercialRelease: "pending-licence-review",
      activation: inactive(),
      priority: size === "79M" ? "primary" : "fallback",
      notes: [
        size === "79M"
          ? "Target Maximum human-prediction model; compare 23M/5M accuracy/latency before approval."
          : "Fallback candidate; must earn resource use on held-out human prediction/calibration metrics.",
        "Human move/WDL likelihood never becomes objective engine truth.",
      ],
    }),
  ),
  {
    id: "allie-v2",
    task: "human move/time research comparator",
    role: "research-comparator",
    readiness: "review",
    version: null,
    license: "pending verification",
    runtime: "native/large-model research infrastructure",
    checksum: null,
    source: "https://github.com/y0mingzhang/allie",
    releaseEligible: false,
    providerState: "research-only",
    objectiveAuthority: false,
    commercialRelease: "pending-licence-review",
    activation: inactive(),
    priority: "research",
    notes: [
      "No required LLM integration; weights/cost/licence and complementary benefit must be measured before activation.",
    ],
  },
  {
    id: "oxi",
    task: "rating/clock-conditioned human move research comparator",
    role: "research-comparator",
    readiness: "review",
    version: null,
    license: "pending verification",
    runtime: "research",
    checksum: null,
    source: "https://github.com/marcusbuffett/oxi",
    releaseEligible: false,
    providerState: "research-only",
    objectiveAuthority: false,
    commercialRelease: "pending-licence-review",
    activation: inactive(),
    priority: "research",
    notes: [
      "Advertised prediction quality is not independent ChessMettle evidence; runtime/weights/terms remain REVIEW.",
    ],
  },
  {
    id: "chessmimic-reference",
    task: "noncommercial research reference for move/clock/outcome modelling",
    role: "research-comparator",
    readiness: "block",
    version: null,
    license: "PolyForm Noncommercial 1.0.0",
    runtime: "research reference only",
    checksum: null,
    source: "https://github.com/thomasj02/1e4_ai",
    releaseEligible: false,
    providerState: "excluded",
    objectiveAuthority: false,
    commercialRelease: "excluded",
    activation: inactive(),
    priority: "research",
    notes: [
      "Code/checkpoints are excluded from commercial release, teacher-label generation and distillation absent separate permission.",
    ],
  },
  ...(
    [
      "clock-error-risk",
      "personal-adaptation",
      "teaching-concept",
      "learning-outcome",
    ] as const
  ).map(
    (id): Phase45ModelEntry => ({
      id: `chessanvil-${id}`,
      task: id.replaceAll("-", " "),
      role:
        id === "clock-error-risk"
          ? "clock-risk"
          : id === "personal-adaptation"
            ? "personal"
            : id === "teaching-concept"
              ? "teaching"
              : "learning-outcome",
      readiness: "review",
      version: null,
      license:
        "ChessMettle-owned weights trained only from permitted/opt-in sources",
      runtime:
        "offline native/GPU training; compatible versioned inference artifact only",
      checksum: null,
      source: "training/phase45",
      releaseEligible: false,
      providerState: "untrained",
      objectiveAuthority: false,
      commercialRelease: "allowed-with-obligations",
      activation: inactive(),
      priority: "primary",
      notes: [
        "No trained checkpoint exists in this source handoff; adequate audited data, frozen holdouts and measured task performance are required before promotion.",
      ],
    }),
  ),
  {
    id: "chessanvil-analysis-controller",
    task: "learned compute allocation and unfamiliar-position escalation",
    role: "analysis-controller",
    readiness: "review",
    version: null,
    license: "ChessMettle",
    runtime: "app controller with optional learned checkpoint",
    checksum: null,
    source: "training/phase45",
    releaseEligible: false,
    providerState: "untrained",
    objectiveAuthority: false,
    commercialRelease: "allowed-with-obligations",
    activation: inactive(),
    priority: "primary",
    notes: [
      "Current deterministic scheduler remains champion until a learned controller beats spending the same saved resources on full Stockfish.",
    ],
  },
];

export function modelReadiness(id: string): Phase45Readiness {
  return (
    PHASE45_MODEL_REGISTRY.find((model) => model.id === id)?.readiness ??
    "review"
  );
}

export function assertCompatibleFusion(modelIds: string[]): void {
  const models = modelIds
    .map((id) => PHASE45_MODEL_REGISTRY.find((model) => model.id === id))
    .filter(Boolean) as Phase45ModelEntry[];
  const roles = new Set(models.map((model) => model.role));
  if (
    roles.has("objective") &&
    (roles.has("human-move") ||
      roles.has("clock-risk") ||
      roles.has("teaching"))
  ) {
    throw new Error(
      "Phase 45 forbids averaging/merging objective engine scores with human, clock-risk or teaching predictions.",
    );
  }
  if (models.some((model) => model.id === "chessmimic-reference")) {
    throw new Error(
      "ChessMimic artifacts are excluded from commercial ChessMettle model fusion absent separate permission.",
    );
  }
}
