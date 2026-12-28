import type { PropertyRecord, SearchCriteria } from "@pse/shared-types";
import { generateSearchQueries } from "@pse/ai";
import { SOURCE_ADAPTERS } from "@pse/source-adapters";
import { rankProperties } from "@pse/matching";
import { findDuplicateCandidates } from "@pse/deduplication";

export interface SearchJobPayload {
  jobId: string;
  searchId: string;
  organisationId: string;
  criteria: SearchCriteria;
  repositoryProperties: PropertyRecord[];
}

export async function runSearchPipeline(payload: SearchJobPayload) {
  const queries = generateSearchQueries(payload.criteria);
  const sourceSummaries: Array<{
    sourceKey: string;
    status: "ok" | "awaiting_credentials" | "failed";
    found: number;
    error?: string;
  }> = [];

  for (const adapter of SOURCE_ADAPTERS) {
    try {
      const health = await adapter.healthCheck();
      if (health.status === "awaiting_credentials") {
        sourceSummaries.push({ sourceKey: adapter.sourceKey, status: "awaiting_credentials", found: 0 });
        continue;
      }
      const listings = await adapter.search({ queries, criteria: payload.criteria, limit: 25 });
      sourceSummaries.push({ sourceKey: adapter.sourceKey, status: "ok", found: listings.length });
    } catch (err) {
      sourceSummaries.push({
        sourceKey: adapter.sourceKey,
        status: "failed",
        found: 0,
        error: err instanceof Error ? err.message : "Unknown adapter failure",
      });
    }
  }

  const duplicates = findDuplicateCandidates(payload.repositoryProperties);
  const matches = rankProperties(payload.repositoryProperties, payload.criteria, payload.searchId);

  return {
    jobId: payload.jobId,
    searchId: payload.searchId,
    queries,
    sourceSummaries,
    duplicatesCount: duplicates.length,
    matches,
    completedAt: new Date().toISOString(),
  };
}
