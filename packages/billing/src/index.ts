import type { PlanEntitlements, SubscriptionPlan } from "@pse/shared-types";

/**
 * Centralised subscription entitlement configuration.
 * Limits must never be hardcoded across application components.
 */
export const PLAN_ENTITLEMENTS: Record<SubscriptionPlan, PlanEntitlements> = {
  free: {
    plan: "free",
    label: "Free",
    monthlyPriceNgn: 0,
    annualPriceNgn: 0,
    maxSeats: 1,
    monthlySearches: 10,
    monthlyAiParses: 15,
    monthlyPdfExports: 3,
    features: {
      aiBriefParsing: true,
      propertyComparison: true,
      brandedPdfReports: true,
      teamWorkspace: false,
      apiAccess: false,
      customSourceAdapters: false,
    },
  },
  professional: {
    plan: "professional",
    label: "Professional",
    monthlyPriceNgn: 35000,
    annualPriceNgn: 350000,
    maxSeats: 1,
    monthlySearches: 120,
    monthlyAiParses: 200,
    monthlyPdfExports: 40,
    features: {
      aiBriefParsing: true,
      propertyComparison: true,
      brandedPdfReports: true,
      teamWorkspace: false,
      apiAccess: false,
      customSourceAdapters: false,
    },
  },
  agency: {
    plan: "agency",
    label: "Agency",
    monthlyPriceNgn: 120000,
    annualPriceNgn: 1200000,
    maxSeats: 10,
    monthlySearches: 600,
    monthlyAiParses: 1000,
    monthlyPdfExports: 200,
    features: {
      aiBriefParsing: true,
      propertyComparison: true,
      brandedPdfReports: true,
      teamWorkspace: true,
      apiAccess: true,
      customSourceAdapters: false,
    },
  },
  enterprise: {
    plan: "enterprise",
    label: "Enterprise",
    monthlyPriceNgn: 350000,
    annualPriceNgn: 3500000,
    maxSeats: 100,
    monthlySearches: 5000,
    monthlyAiParses: 10000,
    monthlyPdfExports: 2000,
    features: {
      aiBriefParsing: true,
      propertyComparison: true,
      brandedPdfReports: true,
      teamWorkspace: true,
      apiAccess: true,
      customSourceAdapters: true,
    },
  },
};

export interface UsageCheckResult {
  allowed: boolean;
  limit: number;
  used: number;
  remaining: number;
  message?: string;
}

export function checkQuota(
  plan: SubscriptionPlan,
  metric: "searches" | "aiParses" | "pdfExports",
  used: number
): UsageCheckResult {
  const ent = PLAN_ENTITLEMENTS[plan];
  const limit =
    metric === "searches"
      ? ent.monthlySearches
      : metric === "aiParses"
      ? ent.monthlyAiParses
      : ent.monthlyPdfExports;

  const remaining = Math.max(0, limit - used);
  const allowed = used < limit;

  return {
    allowed,
    limit,
    used,
    remaining,
    message: allowed
      ? undefined
      : `Monthly ${metric} limit reached (${used}/${limit}) on the ${ent.label} plan. Upgrade to continue without interruption.`,
  };
}

/**
 * Provider-independent billing interface prepared for Paystack.
 * Live billing is intentionally disabled until PAYSTACK_SECRET_KEY is configured.
 */
export interface BillingProvider {
  providerKey: "paystack" | "development";
  isConfigured(): boolean;
  createCheckoutSession(input: {
    organisationId: string;
    plan: SubscriptionPlan;
    interval: "monthly" | "annual";
    email: string;
  }): Promise<{ status: "awaiting_credentials" | "ready"; checkoutUrl?: string; message: string }>;
}

export const paystackBillingProvider: BillingProvider = {
  providerKey: "paystack",
  isConfigured() {
    return Boolean(process.env.PAYSTACK_SECRET_KEY);
  },
  async createCheckoutSession({ plan, interval }) {
    if (!this.isConfigured()) {
      return {
        status: "awaiting_credentials",
        message: `Paystack live checkout for ${plan} (${interval}) is prepared but awaiting PAYSTACK_SECRET_KEY configuration.`,
      };
    }
    return {
      status: "ready",
      message: "Paystack credentials detected. Ready to initialise transaction via Paystack API.",
    };
  },
};
