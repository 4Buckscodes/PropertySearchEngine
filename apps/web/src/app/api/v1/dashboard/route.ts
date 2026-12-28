import { NextResponse } from "next/server";
import { getWorkspaceState } from "@/lib/workspace-store";

export async function GET() {
  const state = getWorkspaceState();
  const pendingVerification = state.properties.filter((p) =>
    ["discovered", "advertised_online", "unconfirmed", "contacted"].includes(p.verificationStatus)
  ).length;
  const confirmedAvailable = state.properties.filter(
    (p) => p.verificationStatus === "confirmed_available"
  ).length;

  return NextResponse.json({
    data: {
      metrics: {
        totalProperties: state.properties.length,
        savedLeads: state.savedPropertyIds.length,
        pendingVerification,
        confirmedAvailable,
        activeClients: state.clients.length,
        searchesRun: state.usage.searches,
        shortlistsCreated: state.shortlists.length,
      },
      recentActivity: state.auditLogs.slice(0, 6),
      upcomingFollowUps: state.clients
        .filter((c) => c.followUpDate)
        .map((c) => ({
          clientId: c.id,
          clientName: c.fullName,
          referenceCode: c.referenceCode,
          followUpDate: c.followUpDate,
        })),
      recentProperties: state.properties.slice(0, 5),
      organisation: state.organisation,
    },
  });
}
