import { useLocalStorage } from "@/hooks/use-local-storage";
import {
  MAX_REVIEW_RECORDS,
  REVIEW_LEDGER_KEY,
  type ReviewLedgerRecord,
  normalizeReviewLedger,
  upsertReviewRecord,
} from "@/lib/player/review-ledger";
import { useMemo } from "react";

export function useReviewLedger() {
  const [raw, setRaw] = useLocalStorage<ReviewLedgerRecord[]>(
    REVIEW_LEDGER_KEY,
    [],
  );
  const records = useMemo(() => normalizeReviewLedger(raw), [raw]);

  const upsert = (record: ReviewLedgerRecord) => {
    setRaw((current) =>
      upsertReviewRecord(normalizeReviewLedger(current), record),
    );
  };

  const remove = (id: string) => {
    setRaw((current) =>
      normalizeReviewLedger(current).filter((item) => item.id !== id),
    );
  };

  const clear = () => setRaw([]);

  return {
    records: records.slice(0, MAX_REVIEW_RECORDS),
    upsert,
    remove,
    clear,
  };
}
