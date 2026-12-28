import { NextResponse } from "next/server";
import { getWorkspaceState } from "@/lib/workspace-store";

export async function POST(
  _req: Request,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  const state = getWorkspaceState();
  const exists = state.properties.some((p) => p.id === id);
  if (!exists) {
    return NextResponse.json({ error: "Property not found" }, { status: 404 });
  }

  const idx = state.savedPropertyIds.indexOf(id);
  let saved: boolean;
  if (idx >= 0) {
    state.savedPropertyIds.splice(idx, 1);
    saved = false;
  } else {
    state.savedPropertyIds.push(id);
    saved = true;
  }

  return NextResponse.json({ data: { propertyId: id, saved } });
}
