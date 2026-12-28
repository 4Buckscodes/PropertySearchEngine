import { NextResponse } from "next/server";
import { parsePropertyBrief } from "@pse/ai";
import { getWorkspaceState } from "@/lib/workspace-store";
import { checkQuota } from "@pse/billing";

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const rawBrief = typeof body?.rawBrief === "string" ? body.rawBrief.trim() : "";
    if (rawBrief.length < 5) {
      return NextResponse.json(
        { error: "Please provide a property requirement brief (at least 5 characters)." },
        { status: 400 }
      );
    }

    const state = getWorkspaceState();
    const quota = checkQuota(state.organisation.subscriptionPlan, "aiParses", state.usage.aiParses);
    if (!quota.allowed) {
      return NextResponse.json({ error: quota.message, quota }, { status: 429 });
    }

    const parsed = parsePropertyBrief(rawBrief);
    state.usage.aiParses += 1;

    return NextResponse.json({ data: parsed });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to parse brief" },
      { status: 500 }
    );
  }
}
