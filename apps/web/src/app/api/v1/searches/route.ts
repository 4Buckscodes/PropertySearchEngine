import { NextResponse } from "next/server";
import { SearchCriteriaSchema } from "@pse/shared-validation";
import { rankProperties } from "@pse/matching";
import { generateSearchQueries } from "@pse/ai";
import { getAllSourceHealth } from "@pse/source-adapters";
import { checkQuota } from "@pse/billing";
import { getWorkspaceState } from "@/lib/workspace-store";

export async function GET() {
  const state = getWorkspaceState();
  return NextResponse.json({ data: state.searches });
}

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const parsedCriteria = SearchCriteriaSchema.safeParse(body?.criteria);
    if (!parsedCriteria.success) {
      return NextResponse.json(
        { error: "Invalid search criteria", details: parsedCriteria.error.flatten() },
        { status: 400 }
      );
    }

    const state = getWorkspaceState();
    const quota = checkQuota(state.organisation.subscriptionPlan, "searches", state.usage.searches);
    if (!quota.allowed) {
      return NextResponse.json({ error: quota.message, quota }, { status: 429 });
    }

    const searchId = `srch-${Date.now()}`;
    const criteria = parsedCriteria.data;
    const queries = generateSearchQueries(criteria);
    const sourceHealth = await getAllSourceHealth();
    const matches = rankProperties(state.properties, criteria, searchId);

    const searchRecord = {
      id: searchId,
      organisationId: state.organisation.id,
      clientId: typeof body?.clientId === "string" ? body.clientId : null,
      criteria,
      status: "completed" as const,
      resultCount: matches.filter((m) => m.tier !== "excluded").length,
      createdAt: new Date().toISOString(),
    };

    state.searches.unshift(searchRecord);
    state.usage.searches += 1;

    return NextResponse.json({
      data: {
        search: searchRecord,
        queries,
        sourceHealth,
        matches,
        properties: state.properties,
      },
    });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to run search" },
      { status: 500 }
    );
  }
}
