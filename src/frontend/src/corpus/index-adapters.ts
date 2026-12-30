import type {
  PositionEvidenceFilters,
  VariationNode,
} from "./position-evidence";
import type {
  CorpusIndex,
  CorpusIndexPositionRequest,
  CorpusIndexPositionResponse,
  CorpusRuntimeState,
} from "./runtime-storage";
import type { EvaluationRecord, PositionHash } from "./types";

export interface CorpusIndexGateway {
  health(): Promise<{ ok: boolean; detail?: string }>;
  position(
    request: CorpusIndexPositionRequest,
  ): Promise<CorpusIndexPositionResponse | null>;
  openingTree(
    positionHash: PositionHash,
    filters?: PositionEvidenceFilters,
    depth?: number,
  ): Promise<VariationNode | null>;
  evaluations(
    positionHash: PositionHash,
    normalizedFEN?: string,
  ): Promise<EvaluationRecord[]>;
}

/** ICP/query-service adapter. No raw corpus bytes are scanned here. */
export class GatewayCorpusIndex implements CorpusIndex {
  readonly indexId: string;
  private readonly gateway: CorpusIndexGateway;

  constructor(indexId: string, gateway: CorpusIndexGateway) {
    this.indexId = indexId;
    this.gateway = gateway;
  }

  async health(): Promise<{ state: CorpusRuntimeState; detail?: string }> {
    try {
      const result = await this.gateway.health();
      return result.ok
        ? { state: "AVAILABLE" }
        : { state: "DEGRADED", detail: result.detail };
    } catch (error) {
      return { state: "UNAVAILABLE", detail: String(error) };
    }
  }

  position(
    request: CorpusIndexPositionRequest,
  ): Promise<CorpusIndexPositionResponse | null> {
    return this.gateway.position(request);
  }

  openingTree(
    positionHash: PositionHash,
    filters?: PositionEvidenceFilters,
    depth?: number,
  ): Promise<VariationNode | null> {
    return this.gateway.openingTree(positionHash, filters, depth);
  }

  evaluations(
    positionHash: PositionHash,
    normalizedFEN?: string,
  ): Promise<EvaluationRecord[]> {
    return this.gateway.evaluations(positionHash, normalizedFEN);
  }
}
