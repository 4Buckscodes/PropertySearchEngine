export interface PhotoPrint {
  /** 16 hex characters each. */
  dhash: string;
  phash: string;
}

const bitsToHex = (bits: boolean[]): string => {
  let hex = "";
  for (let i = 0; i < bits.length; i += 4) {
    hex += bits.slice(i, i + 4).reduce((n, b) => n * 2 + (b ? 1 : 0), 0).toString(16);
  }
  return hex;
};

/** Takes a 32x32 greyscale image. Returns null for a blank or near-blank picture. */
export function fingerprint(grey32: ArrayLike<number>): PhotoPrint | null {
  const N = 32;
  if (grey32.length !== N * N) throw new Error("fingerprint needs a 32x32 greyscale image");
  const px = Array.from(grey32);
  const mean = px.reduce((a, b) => a + b, 0) / px.length;
  const spread = Math.sqrt(px.reduce((a, b) => a + (b - mean) ** 2, 0) / px.length);
  if (spread < 10) return null;

  // dHash: is each cell of a 9x8 grid brighter than its right-hand neighbour?
  const cell = (cx: number, cy: number) => {
    const x0 = Math.floor((cx * N) / 9), x1 = Math.floor(((cx + 1) * N) / 9);
    let sum = 0, count = 0;
    for (let y = cy * 4; y < cy * 4 + 4; y++) for (let x = x0; x < x1; x++) { sum += px[y * N + x]; count++; }
    return sum / count;
  };
  const d: boolean[] = [];
  for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) d.push(cell(x, y) > cell(x + 1, y));

  // pHash: the picture's 8x8 lowest frequencies compared with their median.
  const cos = Array.from({ length: 8 }, (_, u) => Array.from({ length: N }, (_, x) => Math.cos(((2 * x + 1) * u * Math.PI) / (2 * N))));
  const freq: number[] = [];
  for (let v = 0; v < 8; v++) {
    for (let u = 0; u < 8; u++) {
      let sum = 0;
      for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) sum += px[y * N + x] * cos[u][x] * cos[v][y];
      freq.push(sum);
    }
  }
  const sorted = freq.slice(1).sort((a, b) => a - b);
  const median = sorted[Math.floor(sorted.length / 2)];
  return { dhash: bitsToHex(d), phash: bitsToHex(freq.map((f, i) => i > 0 && f > median)) };
}

function distance(a: string, b: string): number {
  let bits = 0;
  for (let i = 0; i < a.length; i++) {
    let x = parseInt(a[i], 16) ^ parseInt(b[i], 16);
    while (x) { bits += x & 1; x >>= 1; }
  }
  return bits;
}

/** True when two prints look like the same picture after resizing or recompression. */
export function samePhoto(a: PhotoPrint, b: PhotoPrint): boolean {
  return distance(a.dhash, b.dhash) <= 10 && distance(a.phash, b.phash) <= 12;
}
