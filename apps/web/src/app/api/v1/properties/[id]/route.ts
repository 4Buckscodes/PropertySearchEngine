import { NextResponse } from "next/server";
import { detectDuplicatePair } from "@pse/deduplication";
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

  // Detect duplicate candidates against other workspace properties
  const duplicateCandidates = state.properties
    .filter((other) => other.id !== property.id)
    .map((other) => {
      const candidate = detectDuplicatePair(property, other);
      if (!candidate) return null;
      return {
        ...candidate,
        otherProperty: {
          id: other.id,
          title: other.title,
          locationArea: other.locationArea,
          askingPrice: other.askingPrice,
          currency: other.currency,
          verificationStatus: other.verificationStatus,
        },
      };
    })
    .filter((x): x is NonNullable<typeof x> => x !== null)
    .sort((a, b) => b.score - a.score);

  // Comparable advertised asking prices (same city + transaction type + area or property type)
  const comparables = state.properties.filter(
    (other) =>
      other.id !== property.id &&
      other.transactionType === property.transactionType &&
      other.currency === property.currency &&
      other.askingPrice !== null &&
      (other.locationArea.toLowerCase() === property.locationArea.toLowerCase() ||
        other.propertyType === property.propertyType)
  );

  const compPrices = comparables
    .map((c) => c.askingPrice)
    .filter((n): n is number => n !== null);

  const priceComparison =
    compPrices.length > 0
      ? {
          count: compPrices.length,
          min: Math.min(...compPrices),
          max: Math.max(...compPrices),
          average: Math.round(compPrices.reduce((sum, n) => sum + n, 0) / compPrices.length),
          currency: property.currency,
          note: "Based on advertised asking prices in the current workspace repository — not an independent market valuation.",
        }
      : null;

  return NextResponse.json({
    data: {
      property,
      verificationHistory,
      isSaved,
      duplicateCandidates,
      priceComparison,
    },
  });
}
