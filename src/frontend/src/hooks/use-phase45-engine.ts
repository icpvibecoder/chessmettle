import {
  type Phase45MaximumReviewRequest,
  type Phase45MaximumReviewResult,
  runPhase45MaximumReview,
} from "@/lib/phase45/maximum-review";
import {
  Phase45EngineSession,
  type Phase45SearchRequest,
} from "@/lib/phase45/phase45-engine";
import { loadPhase45ConfiguredProviders } from "@/lib/phase45/provider-config";
import type { Phase45SearchResult } from "@/lib/phase45/types";
import { useCallback, useEffect, useRef, useState } from "react";

export function usePhase45Engine() {
  const sessionRef = useRef<Phase45EngineSession | null>(null);
  const reviewAbortRef = useRef<AbortController | null>(null);
  const [isThinking, setIsThinking] = useState(false);
  const [lastResult, setLastResult] = useState<Phase45SearchResult | null>(
    null,
  );
  const [lastMaximumReview, setLastMaximumReview] =
    useState<Phase45MaximumReviewResult | null>(null);

  useEffect(() => {
    const session = new Phase45EngineSession();
    sessionRef.current = session;
    return () => {
      reviewAbortRef.current?.abort();
      session.cancel();
      sessionRef.current = null;
    };
  }, []);

  const analyze = useCallback(async (request: Phase45SearchRequest) => {
    const session = sessionRef.current;
    if (!session) return null;
    setIsThinking(true);
    try {
      const result = await session.search(request);
      if (!result.stale) setLastResult(result);
      return result;
    } finally {
      setIsThinking(false);
    }
  }, []);

  const maximumReview = useCallback(
    async (
      request: Omit<
        Phase45MaximumReviewRequest,
        "lc0" | "human" | "nativeStockfish" | "signal"
      >,
    ) => {
      const session = sessionRef.current;
      if (!session) return null;
      reviewAbortRef.current?.abort();
      const controller = new AbortController();
      reviewAbortRef.current = controller;
      const configured = loadPhase45ConfiguredProviders();

      setIsThinking(true);
      try {
        const result = await runPhase45MaximumReview(
          {
            ...request,
            lc0: configured.lc0,
            human: configured.human,
            nativeStockfish: configured.nativeStockfish,
            signal: controller.signal,
          },
          session,
        );
        if (configured.reviewReasons.length) {
          result.uncertaintyReasons.push(...configured.reviewReasons);
          result.uncertain = true;
        }
        setLastMaximumReview(result);
        if (!result.final.stale) setLastResult(result.final);
        return result;
      } finally {
        if (reviewAbortRef.current === controller) {
          reviewAbortRef.current = null;
        }
        setIsThinking(false);
      }
    },
    [],
  );

  const cancel = useCallback(() => {
    reviewAbortRef.current?.abort();
    reviewAbortRef.current = null;
    sessionRef.current?.cancel();
    setIsThinking(false);
  }, []);

  return {
    analyze,
    maximumReview,
    cancel,
    isThinking,
    lastResult,
    lastMaximumReview,
  };
}
