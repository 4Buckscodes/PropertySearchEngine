import { bad, toId } from "@/lib/listing-check/http";
import { NotFound, getPhoto } from "@/lib/listing-check/store";

export async function GET(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const id = toId((await params).id);
  if (!id) return bad("Unknown photo.", 404);
  try {
    return new Response(new Uint8Array(await getPhoto(id)), { headers: { "content-type": "image/webp", "cache-control": "private, max-age=3600" } });
  } catch (err) {
    if (err instanceof NotFound) return bad(err.message, 404);
    throw err;
  }
}
