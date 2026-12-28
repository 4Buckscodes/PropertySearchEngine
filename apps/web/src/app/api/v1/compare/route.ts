import { NextResponse } from "next/server";
import { buildComparisonSummary } from "@pse/ai";
import { getWorkspaceState } from "@/lib/workspace-store";

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const ids: string[] = Array.isArray(body?.propertyIds)
      ? body.propertyIds.filter((x: unknown): x is string => typeof x === "string")
      : [];

    const state = getWorkspaceState();
    const selected = state.properties.filter((p) => ids.includes(p.id));
    const summary = buildComparisonSummary(selected);

    return NextResponse.json({ data: summary });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to build comparison summary" },
      { status: 500 }
    );
  }
}
