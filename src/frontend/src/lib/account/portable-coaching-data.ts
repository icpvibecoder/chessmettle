import {
  TRAINING_EVIDENCE_KEY,
  TRAINING_EXPOSURE_INDEX_KEY,
  ensureTrainingExposureIndex,
  mergeTrainingExposureIndexJson,
} from "@/lib/training/attempt-ledger";

export const PORTABLE_COACHING_KEYS = [
  "chessanvil.history.v1",
  "chessanvil.repertoire.v1",
  "chessanvil.repertoire.v2",
  "chessanvil.training.progress.v1",
  "chessanvil.training.history.v1",
  "chessanvil.daily-puzzle.v1",
  "chessanvil.mistakes.v1",
  "chessanvil.mistakes.v2",
  "chessanvil.review-ledger.v1",
  "chessanvil.review-ledger.v2",
  "chessanvil.calculation-traces.v1",
  "chessanvil.chess-seasons.v1",
  "chessanvil.digital-twin-calibration.v1",
  "chessanvil.independent-benchmark-attempts.v1",
  "chessanvil.intelligence-predictions.v1",
  "chessanvil.meta-coach.policy-history.v1",
  "chessanvil.meta-coach.omega-policy-history.v1",
  "chessanvil.otb-games.v1",
  "chessanvil.phase48g.personal-intelligence.v1",
  "chessanvil.player-representation.v1",
  "chessanvil.player-representation-history.v1",
  "chessanvil.subjective-evidence.v1",
  "chessanvil.tournament-sessions.v1",
  "chessanvil.training-experiments.v1",
  "chessmettle.training-evidence.v1",
  "chessmettle.training-exposure-index.v1",
  "chessmettle.independent-benchmark-exposures.v1",
] as const;

export const MAX_PORTABLE_COACHING_ENTRY_CHARS = 1_000_000;
export const MAX_PORTABLE_COACHING_EXPORT_CHARS = 8_000_000;

export const PORTABLE_COACHING_SCHEMA =
  "chessmettle.coaching-export.v2" as const;
export const LEGACY_PORTABLE_COACHING_SCHEMA =
  "chessanvil.coaching-export.v1" as const;

export interface PortableCoachingData {
  schema: typeof PORTABLE_COACHING_SCHEMA;
  exportedAt: string;
  values: Partial<Record<(typeof PORTABLE_COACHING_KEYS)[number], string>>;
}

const KEY_SET = new Set<string>(PORTABLE_COACHING_KEYS);
const APPEND_ONLY_EVIDENCE_KEYS = new Set<string>([
  "chessmettle.training-evidence.v1",
  "chessmettle.independent-benchmark-exposures.v1",
  "chessanvil.independent-benchmark-attempts.v1",
]);

function mergeAppendOnlyJson(
  existing: string | null,
  incoming: string,
): string {
  const left = existing ? JSON.parse(existing) : [];
  const right = JSON.parse(incoming);
  if (!Array.isArray(left) || !Array.isArray(right)) {
    throw new Error(
      "Evidence history is malformed and cannot be merged safely.",
    );
  }
  const merged: unknown[] = [];
  const seen = new Set<string>();
  for (const item of [...right, ...left]) {
    if (!item || typeof item !== "object") continue;
    const record = item as Record<string, unknown>;
    const key =
      typeof record.id === "string"
        ? `id:${record.id}`
        : JSON.stringify(record);
    if (seen.has(key)) continue;
    seen.add(key);
    merged.push(record);
  }
  return JSON.stringify(merged.slice(0, 1000));
}

function isPlainRecord(value: unknown): value is Record<string, unknown> {
  return Boolean(value) && typeof value === "object" && !Array.isArray(value);
}

function isSafeTimestamp(value: unknown): value is string {
  return (
    typeof value === "string" &&
    value.length <= 64 &&
    Number.isFinite(Date.parse(value))
  );
}

function validatedValues(
  value: unknown,
): PortableCoachingData["values"] | null {
  if (!isPlainRecord(value)) return null;
  const accepted: PortableCoachingData["values"] = {};
  for (const [key, entry] of Object.entries(value)) {
    if (!KEY_SET.has(key)) return null;
    if (
      typeof entry !== "string" ||
      entry.length > MAX_PORTABLE_COACHING_ENTRY_CHARS
    ) {
      return null;
    }
    accepted[key as (typeof PORTABLE_COACHING_KEYS)[number]] = entry;
  }
  return accepted;
}

export function collectPortableCoachingData(
  storage: Pick<Storage, "getItem" | "setItem"> = window.localStorage,
): PortableCoachingData {
  // Upgrade legacy devices before export so retained reveal/attempt evidence
  // becomes durable even when the user exports before another training action.
  const exposureIndex = ensureTrainingExposureIndex(storage);
  const values: PortableCoachingData["values"] = {};
  for (const key of PORTABLE_COACHING_KEYS) {
    const value = storage.getItem(key);
    if (value === null) continue;

    // Migration may create an empty durable exposure index. It carries no
    // coaching evidence and must not inflate a portable export/restore count.
    if (
      key === TRAINING_EXPOSURE_INDEX_KEY &&
      Object.keys(exposureIndex.positions).length === 0
    ) {
      continue;
    }

    values[key] = value;
  }
  return {
    schema: PORTABLE_COACHING_SCHEMA,
    exportedAt: new Date().toISOString(),
    values,
  };
}

export function serializePortableCoachingData(
  data: PortableCoachingData,
): string {
  if (!isSafeTimestamp(data.exportedAt)) {
    throw new Error("The coaching export has an invalid timestamp.");
  }
  const values = validatedValues(data.values);
  if (!values)
    throw new Error("The coaching export contains unsupported data.");
  const serialized = JSON.stringify({ ...data, values }, null, 2);
  if (serialized.length > MAX_PORTABLE_COACHING_EXPORT_CHARS) {
    throw new Error("The coaching export is too large to save safely.");
  }
  return serialized;
}

export function parsePortableCoachingData(
  text: string,
): PortableCoachingData | null {
  if (!text || text.length > MAX_PORTABLE_COACHING_EXPORT_CHARS) return null;
  try {
    const parsed = JSON.parse(text) as unknown;
    if (!isPlainRecord(parsed)) return null;
    if (
      (parsed.schema !== PORTABLE_COACHING_SCHEMA &&
        parsed.schema !== LEGACY_PORTABLE_COACHING_SCHEMA) ||
      !isSafeTimestamp(parsed.exportedAt)
    ) {
      return null;
    }
    const values = validatedValues(parsed.values);
    if (!values) return null;
    return {
      schema: PORTABLE_COACHING_SCHEMA,
      exportedAt: parsed.exportedAt,
      values,
    };
  } catch {
    return null;
  }
}

export function restorePortableCoachingData(
  data: PortableCoachingData,
  storage: Pick<
    Storage,
    "getItem" | "setItem" | "removeItem"
  > = window.localStorage,
): number {
  const values = validatedValues(data.values);
  if (!isSafeTimestamp(data.exportedAt) || !values) {
    throw new Error(
      "This coaching export failed validation and was not restored.",
    );
  }

  // Migrate any pre-index local reveal/attempt evidence before incoming
  // histories can reorder or truncate the bounded detail log.
  ensureTrainingExposureIndex(storage);

  const previous = new Map<string, string | null>();
  const writes = Object.entries(values) as Array<
    [(typeof PORTABLE_COACHING_KEYS)[number], string]
  >;
  for (const [key] of writes) previous.set(key, storage.getItem(key));

  try {
    for (const [key, value] of writes) {
      const next =
        key === TRAINING_EXPOSURE_INDEX_KEY
          ? mergeTrainingExposureIndexJson(storage.getItem(key), value)
          : APPEND_ONLY_EVIDENCE_KEYS.has(key)
            ? mergeAppendOnlyJson(storage.getItem(key), value)
            : value;
      storage.setItem(key, next);
    }
    // Reconcile the merged detail log back into the durable index. This also
    // covers legacy exports that contain training evidence but no index key.
    if (
      values[TRAINING_EVIDENCE_KEY] !== undefined ||
      values[TRAINING_EXPOSURE_INDEX_KEY] !== undefined
    ) {
      ensureTrainingExposureIndex(storage);
    }
    return writes.length;
  } catch {
    for (const [key, value] of previous) {
      try {
        if (value === null) storage.removeItem(key);
        else storage.setItem(key, value);
      } catch {
        // Best-effort rollback; caller still receives a hard failure.
      }
    }
    throw new Error(
      "This device could not restore the coaching export safely.",
    );
  }
}
