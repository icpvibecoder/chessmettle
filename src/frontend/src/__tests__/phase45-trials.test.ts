import { summarizeMatchedTrainingTrial } from "@/lib/phase45/training-trials";
import { describe, expect, it } from "vitest";

describe("Phase 45 training-outcome honesty", () => {
  it("keeps unrun/undersized trials REVIEW", () => {
    expect(summarizeMatchedTrainingTrial([]).readiness).toBe("review");
    expect(
      summarizeMatchedTrainingTrial([
        {
          participantId: "a",
          arm: "adaptive",
          practiceMinutes: 20,
          repeatedErrorRate: null,
          unseenTransferScore: null,
          delayedRetentionScore: null,
          completed: true,
          returned: false,
          ratingDelta: null,
        },
      ]).readiness,
    ).toBe("review");
  });
});
