export const CLOUD_SYNC_KEYS = [
  "chessanvil.history.v1",
  "chessanvil.repertoire.v1",
  "chessanvil.repertoire.v2",
  "chessanvil.training.progress.v1",
  "chessanvil.training.history.v1",
  "chessanvil.daily-puzzle.v1",
] as const;

export const MAX_CLOUD_SNAPSHOT_CHARS = 200_000;
export const MAX_CLOUD_ENTRY_CHARS = 120_000;

export interface CloudSnapshot {
  version: 1;
  exportedAt: string;
  values: Partial<Record<(typeof CLOUD_SYNC_KEYS)[number], string>>;
}

const CLOUD_SYNC_KEY_SET = new Set<string>(CLOUD_SYNC_KEYS);

function isPlainRecord(value: unknown): value is Record<string, unknown> {
  return !!value && typeof value === "object" && !Array.isArray(value);
}

function isValidExportedAt(value: unknown): value is string {
  return (
    typeof value === "string" &&
    value.length <= 64 &&
    Number.isFinite(Date.parse(value))
  );
}

function isValidValues(value: unknown): value is CloudSnapshot["values"] {
  if (!isPlainRecord(value)) return false;
  for (const [key, entry] of Object.entries(value)) {
    if (!CLOUD_SYNC_KEY_SET.has(key)) return false;
    if (typeof entry !== "string" || entry.length > MAX_CLOUD_ENTRY_CHARS)
      return false;
  }
  return true;
}

export function collectDeviceSnapshot(): CloudSnapshot {
  const values: CloudSnapshot["values"] = {};
  if (typeof window !== "undefined") {
    for (const key of CLOUD_SYNC_KEYS) {
      const value = window.localStorage.getItem(key);
      if (value !== null) values[key] = value;
    }
  }
  return { version: 1, exportedAt: new Date().toISOString(), values };
}

export function snapshotHasData(snapshot: CloudSnapshot): boolean {
  return Object.keys(snapshot.values).length > 0;
}

/**
 * Serialize only the small allowlisted ChessMettle progress envelope. This is
 * a client-side safety limit; the Motoko canister independently enforces the
 * same total ceiling so a direct canister caller cannot bypass it.
 */
export function serializeCloudSnapshot(snapshot: CloudSnapshot): string {
  if (
    !isValidExportedAt(snapshot.exportedAt) ||
    !isValidValues(snapshot.values)
  ) {
    throw new Error(
      "Local training data is not safe to sync. Refresh the page and try again.",
    );
  }
  const serialized = JSON.stringify(snapshot);
  if (serialized.length > MAX_CLOUD_SNAPSHOT_CHARS) {
    throw new Error("Local training data is too large for a cloud snapshot.");
  }
  return serialized;
}

export function parseCloudSnapshot(value: string): CloudSnapshot | null {
  if (!value || value.length > MAX_CLOUD_SNAPSHOT_CHARS) return null;
  try {
    const parsed = JSON.parse(value) as unknown;
    if (!isPlainRecord(parsed)) return null;
    if (
      parsed.version !== 1 ||
      !isValidExportedAt(parsed.exportedAt) ||
      !isValidValues(parsed.values)
    ) {
      return null;
    }
    return {
      version: 1,
      exportedAt: parsed.exportedAt,
      values: parsed.values,
    };
  } catch {
    return null;
  }
}

/**
 * Restore atomically from the user's point of view: if localStorage rejects
 * any write (quota, browser policy, etc.), roll back every key already
 * touched so a failed restore cannot leave a half-restored training state.
 */
export function restoreDeviceSnapshot(snapshot: CloudSnapshot): number {
  if (typeof window === "undefined") return 0;
  if (
    !isValidExportedAt(snapshot.exportedAt) ||
    !isValidValues(snapshot.values)
  ) {
    throw new Error(
      "The cloud snapshot failed validation and was not restored.",
    );
  }

  const previous = new Map<string, string | null>();
  const writes: Array<readonly [string, string]> = [];
  for (const key of CLOUD_SYNC_KEYS) {
    const value = snapshot.values[key];
    if (typeof value !== "string") continue;
    previous.set(key, window.localStorage.getItem(key));
    writes.push([key, value]);
  }

  try {
    for (const [key, value] of writes) window.localStorage.setItem(key, value);
    return writes.length;
  } catch {
    for (const [key, value] of previous) {
      try {
        if (value === null) window.localStorage.removeItem(key);
        else window.localStorage.setItem(key, value);
      } catch {
        // Best effort rollback only; the caller still receives a hard failure.
      }
    }
    throw new Error("This device could not restore the cloud snapshot safely.");
  }
}
