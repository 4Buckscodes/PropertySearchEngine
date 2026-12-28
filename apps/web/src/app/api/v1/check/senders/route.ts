import { bad, respond } from "@/lib/listing-check/http";
import { deleteSender } from "@/lib/listing-check/store";

/** For when an agent says STOP: removes everything they sent. */
export async function DELETE(req: Request) {
  const sender = new URL(req.url).searchParams.get("sender")?.trim();
  return sender ? respond(async () => ({ deleted: await deleteSender(sender) })) : bad("Say whose listings to delete.");
}
