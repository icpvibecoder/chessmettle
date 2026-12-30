export interface VerifiedBoardClaim {
  kind: "fact";
  text: string;
  evidence: string;
}

export interface HumanHypothesis {
  kind: "hypothesis";
  text: string;
  confidence: "low" | "moderate" | "high";
  evidenceCount: number;
}

export interface Phase45Explanation {
  playedMove: string;
  intendedIdea: HumanHypothesis | null;
  verifiedReply: VerifiedBoardClaim | null;
  consequence: VerifiedBoardClaim | null;
  betterAlternative: VerifiedBoardClaim | null;
  lesson: string | null;
  abstained: boolean;
  abstentionReason?: string;
}

export function buildVerifiedExplanation(input: {
  playedMove: string;
  intendedIdea?: HumanHypothesis | null;
  verifiedReply?: VerifiedBoardClaim | null;
  consequence?: VerifiedBoardClaim | null;
  betterAlternative?: VerifiedBoardClaim | null;
  lesson?: string | null;
}): Phase45Explanation {
  const facts = [
    input.verifiedReply,
    input.consequence,
    input.betterAlternative,
  ].filter(Boolean);
  if (!facts.length) {
    return {
      playedMove: input.playedMove,
      intendedIdea: input.intendedIdea ?? null,
      verifiedReply: null,
      consequence: null,
      betterAlternative: null,
      lesson: null,
      abstained: true,
      abstentionReason:
        "No engine/tablebase-verified board consequence is available; ChessMettle will not manufacture an explanation.",
    };
  }
  return {
    playedMove: input.playedMove,
    intendedIdea: input.intendedIdea ?? null,
    verifiedReply: input.verifiedReply ?? null,
    consequence: input.consequence ?? null,
    betterAlternative: input.betterAlternative ?? null,
    lesson: input.lesson ?? null,
    abstained: false,
  };
}
