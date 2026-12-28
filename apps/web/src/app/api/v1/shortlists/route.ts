import { NextResponse } from "next/server";
import { CreateShortlistSchema } from "@pse/shared-validation";
import { buildComparisonSummary } from "@pse/ai";
import { getWorkspaceState } from "@/lib/workspace-store";

export async function GET() {
  const state = getWorkspaceState();
  return NextResponse.json({
    data: state.shortlists,
    clients: state.clients,
    properties: state.properties,
  });
}

export async function POST(req: Request) {
  const body = await req.json();
  const parsed = CreateShortlistSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Invalid shortlist payload", details: parsed.error.flatten() },
      { status: 400 }
    );
  }

  const state = getWorkspaceState();
  const selectedProps = state.properties.filter((p) => parsed.data.propertyIds.includes(p.id));
  const summary = buildComparisonSummary(selectedProps);
  const now = new Date().toISOString();
  const refNum = String(state.shortlists.length + 1).padStart(3, "0");

  const shortlist = {
    id: `sl-${Date.now()}`,
    organisationId: state.organisation.id,
    clientId: parsed.data.clientId,
    title: parsed.data.title,
    referenceCode: `AAR-SL-2026-${refNum}`,
    searchRequirements: parsed.data.searchRequirements,
    comparisonSummary: [...summary.advantages, ...summary.tradeoffs].join(" "),
    propertyIds: parsed.data.propertyIds,
    itemNotes: {},
    includeContacts: parsed.data.includeContacts,
    includeSourceLinks: parsed.data.includeSourceLinks,
    createdAt: now,
    updatedAt: now,
  };

  state.shortlists.unshift(shortlist);
  return NextResponse.json({ data: shortlist }, { status: 201 });
}
