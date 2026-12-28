import { NextResponse } from "next/server";
import { PLAN_ENTITLEMENTS, checkQuota } from "@pse/billing";
import { getWorkspaceState } from "@/lib/workspace-store";

export async function GET() {
  const state = getWorkspaceState();
  const plan = state.organisation.subscriptionPlan;
  const entitlements = PLAN_ENTITLEMENTS[plan];

  return NextResponse.json({
    data: {
      organisation: state.organisation,
      entitlements,
      quotas: {
        searches: checkQuota(plan, "searches", state.usage.searches),
        aiParses: checkQuota(plan, "aiParses", state.usage.aiParses),
        pdfExports: checkQuota(plan, "pdfExports", state.usage.pdfExports),
      },
      allPlans: Object.values(PLAN_ENTITLEMENTS),
      auditLogs: state.auditLogs.slice(0, 20),
    },
  });
}
