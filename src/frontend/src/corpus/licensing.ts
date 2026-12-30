import type {
  CorpusDatasetProvenance,
  CorpusLicense,
  CorpusSource,
} from "@/corpus/types";

export class CorpusLicenseError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "CorpusLicenseError";
  }
}

export function isSourceApprovedForIngestion(source: CorpusSource): boolean {
  const license = source.license;
  return Boolean(
    source.enabledForIngestion &&
      license.approval === "APPROVED" &&
      license.redistributionAllowed &&
      license.commercialUseAllowed &&
      !license.isolationRequired,
  );
}

export function assertSourceApprovedForIngestion(source: CorpusSource): void {
  if (!isSourceApprovedForIngestion(source)) {
    throw new CorpusLicenseError(
      `Corpus source ${source.sourceId} is not approved for ingestion: ${source.license.approval}`,
    );
  }
}

export function assertProvenanceComplete(
  provenance: CorpusDatasetProvenance,
): void {
  const required = [
    provenance.source,
    provenance.sourceUrl,
    provenance.license,
    provenance.licenseUrl,
    provenance.retrievedAt,
    provenance.datasetVersion,
    provenance.checksum?.algorithm,
    provenance.checksum?.value,
    provenance.transformVersion,
  ];

  if (required.some((value) => typeof value !== "string" || !value.trim())) {
    throw new CorpusLicenseError(
      "Dataset provenance is incomplete; source, URLs, retrieval time, version, checksum and transform version are mandatory.",
    );
  }

  if (!/^https:\/\//i.test(provenance.sourceUrl)) {
    throw new CorpusLicenseError("Dataset sourceUrl must be an HTTPS URL.");
  }
  if (!/^https:\/\//i.test(provenance.licenseUrl)) {
    throw new CorpusLicenseError("Dataset licenseUrl must be an HTTPS URL.");
  }
  if (!Number.isFinite(Date.parse(provenance.retrievedAt))) {
    throw new CorpusLicenseError(
      "Dataset retrievedAt must be an ISO-compatible timestamp.",
    );
  }
}

export function explainLicense(license: CorpusLicense): string {
  if (license.approval === "APPROVED") {
    return `${license.name} — approved for the declared ChessMettle corpus use.`;
  }
  if (license.approval === "ISOLATED_REVIEW_REQUIRED") {
    return `${license.name} — isolated and disabled until a separate rights review approves the exact dataset.`;
  }
  return `${license.name} — blocked because redistribution/commercial rights are not sufficiently clear.`;
}
