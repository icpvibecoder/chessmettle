import {
  type TablebaseFetch,
  type TablebaseResult,
  isTablebaseEligible,
  probeTablebase,
} from "@/lib/chess/tablebase";

export interface Phase45TablebaseResult {
  exact: boolean;
  scope: "root-remote" | "in-search-local" | "unavailable";
  result: TablebaseResult | null;
  reviewReasons: string[];
}

export async function probePhase45SyzygyRoot(
  fen: string,
  fetcher?: TablebaseFetch,
): Promise<Phase45TablebaseResult> {
  if (!isTablebaseEligible(fen)) {
    return {
      exact: false,
      scope: "unavailable",
      result: null,
      reviewReasons: [
        "Position has more than seven pieces or invalid tablebase piece count.",
      ],
    };
  }
  try {
    const result = await probeTablebase(fen, fetcher);
    return {
      exact: true,
      scope: "root-remote",
      result,
      reviewReasons: [
        "Exactness applies to the returned Syzygy root probe under supported WDL/DTZ/50-move semantics; this does not imply in-search probing is configured.",
      ],
    };
  } catch (error) {
    return {
      exact: false,
      scope: "unavailable",
      result: null,
      reviewReasons: [
        error instanceof Error ? error.message : "Syzygy provider unavailable.",
      ],
    };
  }
}
