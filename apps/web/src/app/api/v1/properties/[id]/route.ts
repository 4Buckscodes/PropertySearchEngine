import { NextResponse } from "next/server";
import { getWorkspaceState } from "@/lib/workspace-store";

export async function GET(
  _req: Request,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  const state = getWorkspaceState();
  const property = state.properties.find((p) => p.id === id);

  if (!property) {
    return NextResponse.json({ error: "Property not found" }, { status: 404 });
  }

  const verificationHistory = state.verificationRecords.filter((v) => v.propertyId === id);
  const isSaved = state.savedPropertyIds.includes(id);

  return NextResponse.json({
    data: {
      property,
      verificationHistory,
      isSaved,
    },
  });
}
