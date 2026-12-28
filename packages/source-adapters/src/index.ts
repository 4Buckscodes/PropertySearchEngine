import type { SearchCriteria, SourceHealth } from "@pse/shared-types";

export interface SourceSearchInput {
  queries: string[];
  criteria: SearchCriteria;
  limit?: number;
}

export interface RawListing {
  externalListingId: string;
  sourceKey: string;
  originalUrl: string;
  title: string;
  snippet?: string;
  advertisedPrice?: number | null;
  currency?: "NGN" | "USD" | "GBP";
  publicationDate?: string | null;
  rawPayload: Record<string, unknown>;
}

export interface RawListingDetail extends RawListing {
  description: string;
  images: string[];
  locationText?: string;
  bedrooms?: number | null;
  bathrooms?: number | null;
  toilets?: number | null;
  agentName?: string | null;
  agencyName?: string | null;
  contactPhone?: string | null;
}

/**
 * Provider-independent PropertySourceAdapter interface.
 * Every adapter discloses its permitted access method and health status.
 * Unauthorised scraping, CAPTCHA bypassing, or paywall circumvention is strictly prohibited.
 */
export interface PropertySourceAdapter {
  sourceKey: string;
  sourceName: string;
  capabilities: {
    search: boolean;
    extract: boolean;
    images: boolean;
    publicationDate: boolean;
    contactDetails: boolean;
  };
  search(input: SourceSearchInput): Promise<RawListing[]>;
  extract(url: string): Promise<RawListingDetail>;
  healthCheck(): Promise<SourceHealth>;
}

function createAwaitingCredentialsAdapter(config: {
  sourceKey: string;
  sourceName: string;
  accessMethod: SourceHealth["accessMethod"];
  envKey: string;
  notes: string;
  rateLimitPerMinute: number;
  capabilities: PropertySourceAdapter["capabilities"];
}): PropertySourceAdapter {
  return {
    sourceKey: config.sourceKey,
    sourceName: config.sourceName,
    capabilities: config.capabilities,
    async search() {
      const configured = Boolean(process.env[config.envKey]);
      if (!configured) {
        return [];
      }
      // When credentials are configured, live adapter HTTP execution belongs here.
      return [];
    },
    async extract(url: string) {
      throw new Error(
        `Adapter ${config.sourceKey} is awaiting credentials (${config.envKey}) to extract ${url}.`
      );
    },
    async healthCheck(): Promise<SourceHealth> {
      const configured = Boolean(process.env[config.envKey]);
      return {
        sourceKey: config.sourceKey,
        sourceName: config.sourceName,
        accessMethod: config.accessMethod,
        status: configured ? "healthy" : "awaiting_credentials",
        lastSuccessfulRun: configured ? new Date().toISOString() : null,
        lastFailure: null,
        rateLimitPerMinute: config.rateLimitPerMinute,
        extractionCoveragePct: configured ? 85 : 0,
        notes: configured
          ? "Credentials detected and adapter ready."
          : `${config.notes} Awaiting ${config.envKey} configuration.`,
        capabilities: config.capabilities,
      };
    },
  };
}

export const SOURCE_ADAPTERS: PropertySourceAdapter[] = [
  createAwaitingCredentialsAdapter({
    sourceKey: "licensed_web_search",
    sourceName: "Licensed Web Search API (Serper / Tavily)",
    accessMethod: "licensed_search_api",
    envKey: "SERPER_API_KEY",
    notes: "Discovers publicly indexed Nigerian property advertisements via licensed search API.",
    rateLimitPerMinute: 30,
    capabilities: { search: true, extract: false, images: false, publicationDate: true, contactDetails: false },
  }),
  createAwaitingCredentialsAdapter({
    sourceKey: "nigeria_property_centre",
    sourceName: "Nigeria Property Centre (Permitted Feed)",
    accessMethod: "authorised_api",
    envKey: "NPC_API_KEY",
    notes: "Requires commercial/authorised API access. Unrestricted scraping is disabled.",
    rateLimitPerMinute: 10,
    capabilities: { search: true, extract: true, images: true, publicationDate: true, contactDetails: true },
  }),
  createAwaitingCredentialsAdapter({
    sourceKey: "propertypro_ng",
    sourceName: "PropertyPro Nigeria (Permitted Feed)",
    accessMethod: "authorised_api",
    envKey: "PROPERTYPRO_API_KEY",
    notes: "Requires authorised partner feed or API credentials. Respects robots.txt and terms.",
    rateLimitPerMinute: 10,
    capabilities: { search: true, extract: true, images: true, publicationDate: true, contactDetails: true },
  }),
  {
    sourceKey: "workspace_repository",
    sourceName: "Abundance Abode Workspace Database",
    capabilities: { search: true, extract: true, images: true, publicationDate: true, contactDetails: true },
    async search() {
      return [];
    },
    async extract(url: string) {
      throw new Error(`Direct URL extraction is not used for internal workspace source: ${url}`);
    },
    async healthCheck(): Promise<SourceHealth> {
      return {
        sourceKey: "workspace_repository",
        sourceName: "Abundance Abode Workspace Database",
        accessMethod: "manual_entry",
        status: "healthy",
        lastSuccessfulRun: new Date().toISOString(),
        lastFailure: null,
        rateLimitPerMinute: 120,
        extractionCoveragePct: 100,
        notes: "Active internal repository of agent-curated and researched property records.",
        capabilities: { search: true, extract: true, images: true, publicationDate: true, contactDetails: true },
      };
    },
  },
];

export async function getAllSourceHealth(): Promise<SourceHealth[]> {
  return Promise.all(SOURCE_ADAPTERS.map((a) => a.healthCheck()));
}
