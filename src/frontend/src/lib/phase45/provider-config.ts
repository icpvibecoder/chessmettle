import {
  type Phase45NativeStockfishAdapter,
  SameOriginNativeStockfishAdapter,
} from "@/lib/phase45/native-stockfish-provider";
import {
  type Phase45ProviderAdapter,
  type Phase45ProviderIdentity,
  SameOriginPhase45ProviderAdapter,
} from "@/lib/phase45/provider-adapters";

const STORAGE_KEY = "chessanvil.phase45.providers.v2";
const LEGACY_STORAGE_KEY = "chessanvil.phase45.providers.v1";

interface ProviderConfigEntry {
  enabled?: boolean;
  endpoint?: string;
  providerId?: string;
  modelId?: string;
  modelVersion?: string;
  artifactSha256?: string;
  runtime?: string;
  license?: string;
}

interface ProviderConfigDocument {
  schema?: number;
  lc0?: ProviderConfigEntry;
  maia?: ProviderConfigEntry;
  nativeStockfish?: ProviderConfigEntry;
}

export interface Phase45ConfiguredProviders {
  lc0: Phase45ProviderAdapter | null;
  human: Phase45ProviderAdapter | null;
  nativeStockfish: Phase45NativeStockfishAdapter | null;
  reviewReasons: string[];
}

function validIdentity(
  entry: ProviderConfigEntry,
): Phase45ProviderIdentity | null {
  if (
    !entry.providerId ||
    !entry.modelId ||
    !entry.modelVersion ||
    !entry.runtime ||
    !entry.license ||
    !entry.artifactSha256 ||
    !/^[a-f0-9]{64}$/i.test(entry.artifactSha256)
  ) {
    return null;
  }
  return {
    providerId: entry.providerId,
    modelId: entry.modelId,
    modelVersion: entry.modelVersion,
    artifactSha256: entry.artifactSha256.toLowerCase(),
    runtime: entry.runtime,
    license: entry.license,
  };
}

function validateEndpoint(
  entry: ProviderConfigEntry | undefined,
  label: string,
  reviewReasons: string[],
): { identity: Phase45ProviderIdentity; endpoint: string } | null {
  if (!entry?.enabled) return null;
  if (!entry.endpoint?.startsWith("/")) {
    reviewReasons.push(
      `${label} is configured but its endpoint is not a same-origin owned gateway path; provider remains disabled.`,
    );
    return null;
  }
  const identity = validIdentity(entry);
  if (!identity) {
    reviewReasons.push(
      `${label} is configured but lacks a complete artifact identity/checksum/runtime/licence; provider remains disabled.`,
    );
    return null;
  }
  return { identity, endpoint: entry.endpoint };
}

function buildModelAdapter(
  entry: ProviderConfigEntry | undefined,
  job: "alternative-candidates" | "human-move-likelihood",
  label: string,
  reviewReasons: string[],
): Phase45ProviderAdapter | null {
  const validated = validateEndpoint(entry, label, reviewReasons);
  if (!validated) return null;
  return new SameOriginPhase45ProviderAdapter(
    validated.identity,
    job,
    validated.endpoint,
  );
}

function buildNativeAdapter(
  entry: ProviderConfigEntry | undefined,
  reviewReasons: string[],
): Phase45NativeStockfishAdapter | null {
  const validated = validateEndpoint(entry, "Native Stockfish", reviewReasons);
  if (!validated) return null;
  return new SameOriginNativeStockfishAdapter(
    validated.identity,
    validated.endpoint,
  );
}

/**
 * Optional external providers are disabled unless the user/deployment has
 * explicitly configured same-origin owned gateway paths plus exact artifact
 * identities. No credential is stored or accepted here. Authentication must
 * terminate at the trusted gateway/reverse proxy.
 */
export function loadPhase45ConfiguredProviders(): Phase45ConfiguredProviders {
  const reviewReasons: string[] = [];
  if (typeof window === "undefined") {
    return {
      lc0: null,
      human: null,
      nativeStockfish: null,
      reviewReasons,
    };
  }

  let parsed: ProviderConfigDocument | null = null;
  try {
    const raw =
      window.localStorage.getItem(STORAGE_KEY) ??
      window.localStorage.getItem(LEGACY_STORAGE_KEY);
    if (!raw) {
      return {
        lc0: null,
        human: null,
        nativeStockfish: null,
        reviewReasons,
      };
    }
    parsed = JSON.parse(raw) as ProviderConfigDocument;
  } catch {
    reviewReasons.push(
      "Optional provider configuration is malformed; external providers remain disabled.",
    );
    return {
      lc0: null,
      human: null,
      nativeStockfish: null,
      reviewReasons,
    };
  }

  if (parsed?.schema !== 1 && parsed?.schema !== 2) {
    reviewReasons.push(
      "Optional provider configuration schema is unsupported; external providers remain disabled. Reconfigure providers using schema 2.",
    );
    return {
      lc0: null,
      human: null,
      nativeStockfish: null,
      reviewReasons,
    };
  }
  if (parsed.schema === 1) {
    reviewReasons.push(
      "Legacy Phase 45 provider configuration was loaded for Lc0/Maia; native Stockfish requires schema 2 and remains disabled until explicitly configured.",
    );
  }

  return {
    lc0: buildModelAdapter(
      parsed.lc0,
      "alternative-candidates",
      "Lc0",
      reviewReasons,
    ),
    human: buildModelAdapter(
      parsed.maia,
      "human-move-likelihood",
      "Maia",
      reviewReasons,
    ),
    nativeStockfish:
      parsed.schema === 2
        ? buildNativeAdapter(parsed.nativeStockfish, reviewReasons)
        : null,
    reviewReasons,
  };
}

export const PHASE45_PROVIDER_CONFIG_STORAGE_KEY = STORAGE_KEY;
