import { exportCsv } from "@/lib/listing-check/store";

export async function GET() {
  return new Response(await exportCsv(), {
    headers: { "content-type": "text/csv; charset=utf-8", "content-disposition": 'attachment; filename="listings.csv"', "cache-control": "no-store" },
  });
}
