import { NextResponse } from "next/server";
import { z } from "zod";
import { CurrencyCodeSchema, PropertyTypeSchema, TransactionTypeSchema } from "@pse/shared-validation";
import { getWorkspaceState } from "@/lib/workspace-store";

const CreatePropertySchema = z.object({
  title: z.string().min(5, "Title is required"),
  description: z.string().min(5, "Description is required"),
  transactionType: TransactionTypeSchema.default("sale"),
  askingPrice: z.number().positive().nullable().optional(),
  currency: CurrencyCodeSchema.default("NGN"),
  locationArea: z.string().min(2, "Location area is required"),
  locationSubArea: z.string().optional().nullable(),
  city: z.string().default("Lagos"),
  propertyType: PropertyTypeSchema.default("detached_house"),
  bedrooms: z.number().int().min(0).nullable().optional(),
  bathrooms: z.number().int().min(0).nullable().optional(),
  toilets: z.number().int().min(0).nullable().optional(),
  advertisedTitle: z.string().optional().nullable(),
  amenities: z.array(z.string()).default([]),
  sourceUrl: z.string().url().optional().or(z.literal("")),
});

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

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const parsed = CreatePropertySchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Invalid property payload", details: parsed.error.flatten() },
        { status: 400 }
      );
    }

    const state = getWorkspaceState();
    const now = new Date().toISOString();
    const id = `prop-${Date.now()}`;

    const newProperty = {
      id,
      organisationId: state.organisation.id,
      title: parsed.data.title,
      description: parsed.data.description,
      transactionType: parsed.data.transactionType,
      askingPrice: parsed.data.askingPrice ?? null,
      currency: parsed.data.currency,
      locationArea: parsed.data.locationArea,
      locationSubArea: parsed.data.locationSubArea || null,
      city: parsed.data.city,
      state: parsed.data.city,
      address: `${parsed.data.locationArea}${parsed.data.locationSubArea ? `, ${parsed.data.locationSubArea}` : ""}, ${parsed.data.city}`,
      propertyType: parsed.data.propertyType,
      bedrooms: parsed.data.bedrooms ?? null,
      bathrooms: parsed.data.bathrooms ?? null,
      toilets: parsed.data.toilets ?? null,
      amenities: parsed.data.amenities,
      condition: null,
      advertisedTitle: parsed.data.advertisedTitle || null,
      titleVerified: false,
      verificationStatus: "unconfirmed" as const,
      dates: {
        originalPublicationDate: null,
        advertisedUpdateDate: null,
        firstDiscoveredDate: now,
        lastCheckedDate: now,
        publicationDateConfidence: "unknown" as const,
      },
      sources: [
        {
          id: `src-${Date.now()}`,
          sourceKey: "workspace_repository",
          sourceName: "Agent Manual Entry",
          externalListingId: null,
          originalUrl: parsed.data.sourceUrl || `https://abundanceaboderealty.example/properties/${id}`,
          accessMethod: "manual_entry" as const,
          advertisedPrice: parsed.data.askingPrice ?? null,
          currency: parsed.data.currency,
          scrapedAt: now,
        },
      ],
      contacts: [],
      images: [],
      priceHistory: parsed.data.askingPrice
        ? [{ price: parsed.data.askingPrice, currency: parsed.data.currency, observedAt: now, sourceKey: "agent_manual_entry" }]
        : [],
      isDuplicateCandidate: false,
      canonicalPropertyId: null,
      isSponsored: false,
      origin: "agent_supplied" as const,
      createdAt: now,
      updatedAt: now,
    };

    state.properties.unshift(newProperty);
    state.auditLogs.unshift({
      id: `aud-${Date.now()}`,
      organisationId: state.organisation.id,
      userId: state.currentUser.id,
      action: "property.created",
      entityType: "property",
      entityId: id,
      metadata: { origin: "agent_supplied", area: newProperty.locationArea },
      createdAt: now,
    });

    return NextResponse.json({ data: newProperty }, { status: 201 });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to create property" },
      { status: 500 }
    );
  }
}
