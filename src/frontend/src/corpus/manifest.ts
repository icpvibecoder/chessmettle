import type {
  CorpusManifest,
  CorpusSource,
  CorpusSourceId,
} from "@/corpus/types";
import manifestJson from "@/data/corpus/phase48a-corpus-manifest.json";

export const CORPUS_MANIFEST = manifestJson as unknown as CorpusManifest;

const sourceById = new Map(
  CORPUS_MANIFEST.sources.map((source) => [source.sourceId, source]),
);

export function getCorpusSource(
  sourceId: CorpusSourceId,
): CorpusSource | undefined {
  return sourceById.get(sourceId);
}

export function listApprovedCorpusSources(): CorpusSource[] {
  return CORPUS_MANIFEST.sources.filter(
    (source) =>
      source.enabledForIngestion && source.license.approval === "APPROVED",
  );
}

export function listIsolatedCorpusSources(): CorpusSource[] {
  return CORPUS_MANIFEST.sources.filter(
    (source) => source.license.isolationRequired || !source.enabledForIngestion,
  );
}

export function corpusHasBundledBulkData(): boolean {
  return CORPUS_MANIFEST.capacity.bulkDataBundledWithApplication !== false;
}
