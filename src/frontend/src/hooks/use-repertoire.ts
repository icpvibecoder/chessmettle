import {
  LEGACY_REPERTOIRE_KEY,
  REPERTOIRE_KEY,
  type RepertoireEntry,
  readRepertoire,
  removeRepertoireEntry,
  upsertRepertoireEntry,
  writeRepertoire,
} from "@/lib/repertoire/repertoire";
import { useCallback, useEffect, useState } from "react";

export function useRepertoire() {
  const [entries, setEntries] = useState<RepertoireEntry[]>(() =>
    readRepertoire(),
  );

  // Migrate legacy v1 data only when a v2 envelope does not already exist.
  // The effect depends on the hydrated entries, while the storage guard makes
  // the migration idempotent and prevents needless rewrites on later changes.
  useEffect(() => {
    if (typeof window === "undefined") return;
    if (window.localStorage.getItem(REPERTOIRE_KEY)) return;
    if (!window.localStorage.getItem(LEGACY_REPERTOIRE_KEY)) return;
    writeRepertoire(entries);
  }, [entries]);

  const persist = useCallback((next: RepertoireEntry[]) => {
    const stored = writeRepertoire(next);
    setEntries(stored);
    return stored;
  }, []);

  const upsert = useCallback(
    (entry: RepertoireEntry) => persist(upsertRepertoireEntry(entries, entry)),
    [entries, persist],
  );
  const remove = useCallback(
    (id: string) => persist(removeRepertoireEntry(entries, id)),
    [entries, persist],
  );

  return { entries, upsert, remove, setEntries: persist };
}
