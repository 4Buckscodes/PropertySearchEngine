import { preparePhoto, type StoredPhoto } from "@/lib/listing-check/photos";
import { readAdvert } from "@/lib/listing-check/read-advert";
import { bad, respond } from "@/lib/listing-check/http";
import { addAdvert, listHomes } from "@/lib/listing-check/store";

export const maxDuration = 60;
const MAX_PHOTOS = 10;
const MAX_PHOTO_BYTES = 12_000_000;

export async function GET() {
  return respond(listHomes);
}

export async function POST(req: Request) {
  const form = await req.formData().catch(() => null);
  if (!form) return bad("Send the listing as form data.");
  const text = String(form.get("text") ?? "").trim();
  const sender = String(form.get("sender") ?? "").trim();
  const files = form.getAll("photos").filter((f): f is File => f instanceof File && f.size > 0);
  if (text.length < 10) return bad("Paste the listing text first.");
  if (text.length > 6000) return bad("That's too long for one listing. Paste one at a time.");
  if (!sender || sender.length > 40) return bad("Say who sent it, for example A01.");
  if (files.length > MAX_PHOTOS) return bad(`Add up to ${MAX_PHOTOS} photos.`);
  if (files.some((f) => f.size > MAX_PHOTO_BYTES)) return bad("One of the photos is too big. The limit is 12 MB.");

  const photos: StoredPhoto[] = [];
  for (const file of files) {
    try {
      photos.push(await preparePhoto(Buffer.from(await file.arrayBuffer())));
    } catch {
      return bad(`"${file.name}" couldn't be opened as a photo. Remove it and try again.`);
    }
  }
  return respond(async () => addAdvert({ text, sender, photos, read: await readAdvert(text) }));
}
