import { NextResponse } from "next/server";
import { getWorkspaceState } from "@/lib/workspace-store";

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const status = searchParams.get("status");
  const area = searchParams.get("area")?.toLowerCase();

  const state = getWorkspaceState();
  let items = state.properties;

  if (status) {
    items = items.filter((p) => p.verificationStatus === status);
  }
  if (area) {
    items = items.filter((p) => p.locationArea.toLowerCase().includes(area));
  }

  return NextResponse.json({
    data: items,
    savedPropertyIds: state.savedPropertyIds,
  });
}
