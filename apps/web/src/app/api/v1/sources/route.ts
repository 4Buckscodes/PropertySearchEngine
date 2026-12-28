import { NextResponse } from "next/server";
import { getAllSourceHealth } from "@pse/source-adapters";

export async function GET() {
  const sources = await getAllSourceHealth();
  return NextResponse.json({ data: sources });
}
