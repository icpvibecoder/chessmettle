import type { CorpusIndexGateway } from "./index-adapters";
import type {
  PositionEvidenceFilters,
  VariationNode,
} from "./position-evidence";
import type {
  CorpusIndexPositionRequest,
  CorpusIndexPositionResponse,
} from "./runtime-storage";
import type { EvaluationRecord } from "./types";

function base(url: string): string {
  return url.replace(/\/+$/, "");
}

async function readJson(response: Response): Promise<any> {
  if (!response.ok)
    throw new Error(`Reference query returned ${response.status}`);
  return response.json();
}

function normalizePositionResponse(
  request: CorpusIndexPositionRequest,
  raw: any,
): CorpusIndexPositionResponse | null {
  if (!raw || raw.status === "NOT_FOUND") return null;
  if (raw.human) return raw as CorpusIndexPositionResponse;
  if (raw.status && raw.status !== "OK") return null;
  const summary = raw.summary;
  if (!summary || !Number(summary.games)) return null;
  const total = Math.max(1, Number(summary.games));
  const years = Array.isArray(raw.yearUsage) ? raw.yearUsage : [];
  const endYear =
    years.reduce((m: number, x: any) => Math.max(m, Number(x.year) || 0), 0) ||
    null;
  const startYear = endYear == null ? null : Math.max(0, endYear - 2);
  const recentGames =
    startYear == null
      ? 0
      : years.reduce(
          (sum: number, x: any) =>
            sum +
            ((Number(x.year) || 0) >= startYear ? Number(x.games) || 0 : 0),
          0,
        );
  return {
    human: {
      evidenceType: "HUMAN_CORPUS",
      statement: "Humans commonly play this; empirical corpus evidence only.",
      positionHash: request.positionHash,
      filters: request.filters ?? {},
      summary: {
        games: Number(summary.games) || 0,
        whiteWins: Number(summary.whiteWins) || 0,
        draws: Number(summary.draws) || 0,
        blackWins: Number(summary.blackWins) || 0,
      },
      candidateMoves: (raw.commonContinuations ?? []).map((move: any) => ({
        move: String(move.move ?? ""),
        nextPositionHash: String(move.nextPositionHash ?? ""),
        games: Number(move.games) || 0,
        whiteWins: Number(move.whiteWins) || 0,
        draws: Number(move.draws) || 0,
        blackWins: Number(move.blackWins) || 0,
        frequency: (Number(move.games) || 0) / total,
      })),
      historicalTrend: years.map((item: any) => ({
        year: Number(item.year) || 0,
        games: Number(item.games) || 0,
      })),
      recentTrend: {
        windowYears: 3,
        startYear,
        endYear,
        games: recentGames,
        share: recentGames / total,
      },
      openingAssociations: raw.openingAssociations ?? [],
    },
    representativeGames: {
      results:
        raw.representativeGames ?? raw.gamesContainingPosition?.results ?? [],
      nextCursor: raw.gamesContainingPosition?.nextCursor ?? null,
    },
    engine: raw.engine,
  };
}

export class HttpCorpusIndexGateway implements CorpusIndexGateway {
  private readonly baseUrl: string;
  private readonly fetcher: typeof fetch;

  constructor(baseUrl: string, fetcher: typeof fetch = fetch) {
    this.baseUrl = base(baseUrl);
    this.fetcher = fetcher;
  }

  async health(): Promise<{ ok: boolean; detail?: string }> {
    try {
      const response = await this.fetcher(`${this.baseUrl}/health`, {
        cache: "no-store",
      });
      return response.ok
        ? { ok: true }
        : { ok: false, detail: `status ${response.status}` };
    } catch (error) {
      return {
        ok: false,
        detail: error instanceof Error ? error.message : String(error),
      };
    }
  }

  async position(
    request: CorpusIndexPositionRequest,
  ): Promise<CorpusIndexPositionResponse | null> {
    const response = await this.fetcher(`${this.baseUrl}/position`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(request),
      cache: "no-store",
      credentials: "omit",
      referrerPolicy: "no-referrer",
    });
    return normalizePositionResponse(request, await readJson(response));
  }

  async openingTree(
    positionHash: string,
    filters?: PositionEvidenceFilters,
    depth = 3,
  ): Promise<VariationNode | null> {
    const response = await this.fetcher(`${this.baseUrl}/opening-tree`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ positionHash, filters, depth }),
      cache: "no-store",
      credentials: "omit",
      referrerPolicy: "no-referrer",
    });
    const raw = await readJson(response);
    return raw?.status === "NOT_FOUND" ? null : (raw?.value ?? raw ?? null);
  }

  async evaluations(
    positionHash: string,
    normalizedFEN?: string,
  ): Promise<EvaluationRecord[]> {
    const response = await this.fetcher(`${this.baseUrl}/evaluations`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ positionHash, normalizedFEN }),
      cache: "no-store",
      credentials: "omit",
      referrerPolicy: "no-referrer",
    });
    const raw = await readJson(response);
    return Array.isArray(raw)
      ? raw
      : Array.isArray(raw?.results)
        ? raw.results
        : [];
  }
}
