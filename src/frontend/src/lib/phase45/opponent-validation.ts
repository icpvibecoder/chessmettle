export interface OpponentPrediction {
  gameId: string;
  playedMove: string;
  predictedMoves: string[];
  openingFamily?: string | null;
  timestamp?: number | null;
}

export interface OpponentValidationReport {
  sampleSize: number;
  top1Accuracy: number | null;
  top3Accuracy: number | null;
  chronologicalHoldout: boolean;
  readiness: "pass" | "review";
  notes: string[];
}

export function validateOpponentPredictions(
  rows: OpponentPrediction[],
  options: { chronologicalHoldout: boolean; minimumSample?: number } = {
    chronologicalHoldout: true,
  },
): OpponentValidationReport {
  const valid = rows.filter(
    (row) =>
      row.gameId &&
      /^[a-h][1-8][a-h][1-8][qrbn]?$/.test(row.playedMove) &&
      row.predictedMoves.length > 0,
  );
  const top1 = valid.filter(
    (row) => row.predictedMoves[0] === row.playedMove,
  ).length;
  const top3 = valid.filter((row) =>
    row.predictedMoves.slice(0, 3).includes(row.playedMove),
  ).length;
  const min = options.minimumSample ?? 30;
  return {
    sampleSize: valid.length,
    top1Accuracy: valid.length ? top1 / valid.length : null,
    top3Accuracy: valid.length ? top3 / valid.length : null,
    chronologicalHoldout: options.chronologicalHoldout,
    readiness:
      valid.length >= min && options.chronologicalHoldout ? "pass" : "review",
    notes: [
      "Held-out opponent validation measures prediction fit only; it does not prove playing strength.",
      "Style and strength must remain separate and arbitrary blunder injection is not permitted.",
    ],
  };
}
