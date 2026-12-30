import type { PlayerIntelligenceModel } from "@/lib/player/player-intelligence";
import type { ReviewLedgerRecord } from "@/lib/player/review-ledger";
import type { StoredMistake } from "@/lib/training/mistake-library";

export interface CoachTask {
  id: string;
  day: "Mon" | "Wed" | "Fri" | "Sun";
  title: string;
  detail: string;
  href: string;
  minutes: number;
  evidence: string;
}

export interface WeeklyCoachPlan {
  headline: string;
  tasks: CoachTask[];
  evidenceSummary: string;
}

export function buildWeeklyCoachPlan(
  model: PlayerIntelligenceModel,
  mistakes: StoredMistake[],
  records: ReviewLedgerRecord[],
): WeeklyCoachPlan {
  const priorities = model.priorities;
  const first = priorities[0];
  const second = priorities[1];
  const due = mistakes.filter(
    (item) => Date.parse(item.nextReviewAt) <= Date.now(),
  ).length;
  const tasks: CoachTask[] = [
    {
      id: "mistake-review",
      day: "Mon",
      title: "Personal mistake review",
      detail: due
        ? `Clear at least ${Math.min(8, due)} due position${due === 1 ? "" : "s"}.`
        : "Retry your highest-frequency saved mistake positions.",
      href: "/training/mistakes",
      minutes: 15,
      evidence: model.fingerprint.primaryPattern ?? "Personal mistake library",
    },
    {
      id: "calculation",
      day: "Wed",
      title: "Calculation session",
      detail: first
        ? `Use a hard reviewed position with emphasis on ${first.label.toLowerCase()}.`
        : "Run a calculation line from a reviewed position.",
      href: "/training",
      minutes: 20,
      evidence: first
        ? `${first.label}: ${first.score}/100`
        : "Build more review evidence",
    },
    {
      id: "repertoire",
      day: "Fri",
      title: "Opening recall",
      detail:
        second?.id === "opening-recall"
          ? "Rehearse the repertoire branch currently scoring lowest."
          : "Review one White and one Black repertoire line before adding new theory.",
      href: "/openings/repertoire",
      minutes: 15,
      evidence:
        second?.id === "opening-recall"
          ? `${second.label}: ${second.score}/100`
          : "Weekly recall maintenance",
    },
    {
      id: "sparring",
      day: "Sun",
      title: "Targeted sparring",
      detail: first
        ? `Play from a position that stresses ${first.label.toLowerCase()}, then review the game.`
        : "Play one full game and run Game Review 2.0.",
      href: "/play/computer",
      minutes: 25,
      evidence: first
        ? `Primary priority: ${first.label}`
        : "Need more reviewed games",
    },
  ];
  const headline = first
    ? `This week: turn ${first.label.toLowerCase()} from a recurring risk into a trained response.`
    : "This week: build enough review evidence for a truly personal plan.";
  return {
    headline,
    tasks,
    evidenceSummary: `${records.length} reviewed game${records.length === 1 ? "" : "s"}, ${mistakes.length} saved mistake position${mistakes.length === 1 ? "" : "s"}, mastery ${model.mastery === null ? "not yet measured" : `${model.mastery}/100`}.`,
  };
}
