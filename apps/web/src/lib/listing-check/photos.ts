import sharp from "sharp";
import { fingerprint, type PhotoPrint } from "@pse/listing-check";

export interface StoredPhoto {
  image: Buffer;
  print: PhotoPrint | null;
}

/** Shrinks a photo and fingerprints it. Re-encoding also removes its location data. */
export async function preparePhoto(input: Buffer): Promise<StoredPhoto> {
  const upright = await sharp(input, { limitInputPixels: 50_000_000 })
    .rotate()
    .resize(1000, 1000, { fit: "inside", withoutEnlargement: true })
    .flatten({ background: "#ffffff" })
    .toColourspace("srgb")
    .toBuffer();
  const [image, grey] = await Promise.all([
    sharp(upright).resize(640, 640, { fit: "inside", withoutEnlargement: true }).webp({ quality: 72 }).toBuffer(),
    sharp(upright).resize(32, 32, { fit: "fill" }).greyscale().raw().toBuffer(),
  ]);
  return { image, print: fingerprint(grey) };
}
