import { NextResponse } from "next/server";
import { CreateClientSchema } from "@pse/shared-validation";
import { getWorkspaceState } from "@/lib/workspace-store";

export async function GET() {
  const state = getWorkspaceState();
  return NextResponse.json({ data: state.clients });
}

export async function POST(req: Request) {
  const body = await req.json();
  const parsed = CreateClientSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Invalid client data", details: parsed.error.flatten() },
      { status: 400 }
    );
  }

  const state = getWorkspaceState();
  const now = new Date().toISOString();
  const refNum = String(state.clients.length + 1).padStart(3, "0");

  const client = {
    id: `cli-${Date.now()}`,
    organisationId: state.organisation.id,
    assignedAgentId: state.currentUser.id,
    fullName: parsed.data.fullName,
    email: parsed.data.email || null,
    phone: parsed.data.phone || null,
    referenceCode: `AAR-CL-2026-${refNum}`,
    requirementsSummary: parsed.data.requirementsSummary,
    budgetMin: parsed.data.budgetMin ?? null,
    budgetMax: parsed.data.budgetMax ?? null,
    currency: parsed.data.currency,
    preferredLocations: parsed.data.preferredLocations,
    notes: parsed.data.notes,
    followUpDate: parsed.data.followUpDate ?? null,
    createdAt: now,
    updatedAt: now,
  };

  state.clients.unshift(client);
  return NextResponse.json({ data: client }, { status: 201 });
}
