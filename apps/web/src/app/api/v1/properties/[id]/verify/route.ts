import { NextResponse } from "next/server";
import { CreateVerificationRecordSchema } from "@pse/shared-validation";
import { getWorkspaceState } from "@/lib/workspace-store";

export async function POST(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  const state = getWorkspaceState();
  const property = state.properties.find((p) => p.id === id);

  if (!property) {
    return NextResponse.json({ error: "Property not found" }, { status: 404 });
  }

  const body = await req.json();
  const parsed = CreateVerificationRecordSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Invalid verification payload", details: parsed.error.flatten() },
      { status: 400 }
    );
  }

  const previousStatus = property.verificationStatus;
  property.verificationStatus = parsed.data.newStatus;
  if (parsed.data.confirmedAskingPrice) {
    property.askingPrice = parsed.data.confirmedAskingPrice;
    property.priceHistory.push({
      price: parsed.data.confirmedAskingPrice,
      currency: property.currency,
      observedAt: new Date().toISOString(),
      sourceKey: "agent_verification",
    });
  }
  property.updatedAt = new Date().toISOString();
  property.dates.lastCheckedDate = new Date().toISOString();

  const record = {
    id: `ver-${Date.now()}`,
    propertyId: id,
    organisationId: state.organisation.id,
    recordedBy: state.currentUser.id,
    previousStatus,
    newStatus: parsed.data.newStatus,
    contactPerson: parsed.data.contactPerson ?? null,
    contactMethod: parsed.data.contactMethod ?? null,
    contactDate: parsed.data.contactDate ?? new Date().toISOString(),
    confirmedAskingPrice: parsed.data.confirmedAskingPrice ?? null,
    availabilityConfirmed: parsed.data.availabilityConfirmed ?? null,
    inspectionDate: parsed.data.inspectionDate ?? null,
    titleInfoSupplied: parsed.data.titleInfoSupplied ?? null,
    agentResponse: parsed.data.agentResponse ?? null,
    followUpDate: parsed.data.followUpDate ?? null,
    notes: parsed.data.notes,
    createdAt: new Date().toISOString(),
  };

  state.verificationRecords.unshift(record);
  state.auditLogs.unshift({
    id: `aud-${Date.now()}`,
    organisationId: state.organisation.id,
    userId: state.currentUser.id,
    action: "verification.recorded",
    entityType: "property",
    entityId: id,
    metadata: { previousStatus, newStatus: parsed.data.newStatus },
    createdAt: new Date().toISOString(),
  });

  return NextResponse.json({ data: { record, property } }, { status: 201 });
}
